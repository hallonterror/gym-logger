import { AudioPlayer, setAudioModeAsync, useAudioPlayer } from 'expo-audio';
import { activateKeepAwakeAsync, deactivateKeepAwake } from 'expo-keep-awake';
import * as Notifications from 'expo-notifications';
import { useEffect, useRef } from 'react';
import { AppState, Platform, Vibration } from 'react-native';

import { restRemaining } from '@/domain/session';
import { useStore } from '@/store/StoreProvider';

const KEEP_AWAKE_TAG = 'workout';
/** v2: silent channel (the app plays the ding itself). Android channels can't be changed once created. */
const CHANNEL = 'rest-timer-v2';
/** Don't ding for a rest that ran out longer ago than this (the app was paused). */
const LATE_LIMIT_MS = 2000;
/**
 * assets/rest-alarm.m4a is this many seconds of silence followed by the ding.
 * While the phone is locked it plays from (SILENCE − seconds left). Playing audio
 * keeps the app alive, but its timers are paused while locked (Android), so the
 * handover is driven by the track's own position updates instead: just before
 * the silence ends, the app stops the track and plays the ding with the music
 * lowered. If even that doesn't happen, the track's own ding still plays.
 */
const BACKGROUND_SILENCE_S = 480;
/** Hand over this long before the track's own ding, so only one ding plays. */
const HANDOVER_S = 0.6;
/** How often the background track reports its position. */
const TRACK_UPDATE_MS = 200;

const notificationsSupported = Platform.OS !== 'web';

/** Music is lowered ("ducked") while our sound plays; works with the ringer off. */
const DUCKING = {
  playsInSilentMode: true,
  shouldPlayInBackground: true,
  interruptionMode: 'duckOthers',
  interruptionModeAndroid: 'duckOthers',
} as const;
/** For the silent track: mix, so the music isn't lowered for the whole rest. */
const MIXING = {
  playsInSilentMode: true,
  shouldPlayInBackground: true,
  interruptionMode: 'mixWithOthers',
  interruptionModeAndroid: 'mixWithOthers',
} as const;

if (notificationsSupported) {
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: true,
      shouldShowList: true,
      shouldPlaySound: false,
      shouldSetBadge: false,
    }),
  });
}

async function prepareNotifications() {
  if (!notificationsSupported) return;
  try {
    if (Platform.OS === 'android') {
      await Notifications.setNotificationChannelAsync(CHANNEL, {
        name: 'Rest timer',
        importance: Notifications.AndroidImportance.HIGH,
        vibrationPattern: [0, 400, 200, 400],
        sound: null,
      });
    }
    await Notifications.requestPermissionsAsync();
  } catch {
    // Not available here (e.g. Expo Go); the in-app alarm still works.
  }
}

/** Fallback: a silent, vibrating notification when the rest is over. */
async function scheduleRestOver(seconds: number) {
  if (!notificationsSupported || seconds <= 0) return;
  try {
    await Notifications.scheduleNotificationAsync({
      content: { title: 'Rest over', body: 'Time for the next set', sound: false },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL,
        seconds,
        channelId: CHANNEL,
      },
    });
  } catch {
    // See prepareNotifications.
  }
}

async function cancelScheduled() {
  if (!notificationsSupported) return;
  try {
    await Notifications.cancelAllScheduledNotificationsAsync();
  } catch {
    // See prepareNotifications.
  }
}

function stop(player: AudioPlayer) {
  try {
    player.pause();
  } catch {
    // Already stopped.
  }
}

/**
 * Lives at the app root so it works on every screen while a workout is in
 * progress: optionally keeps the screen on, and buzzes and dings when a rest
 * is over, also with the phone locked.
 */
export function RestAlarm() {
  const { active, state } = useStore();
  const keepScreenOn = state.settings.keepScreenOn;
  const ding = useAudioPlayer(require('../../assets/ding.wav'));
  const backgroundTrack = useAudioPlayer(require('../../assets/rest-alarm.m4a'), {
    updateInterval: TRACK_UPDATE_MS,
  });
  const trackPlaying = useRef(false);
  /** endsAt of the rest that has already been signalled, so it dings only once. */
  const alerted = useRef<string | null>(null);
  const rest = active?.rest;
  const latestRest = useRef(rest);
  latestRest.current = rest;
  const inWorkout = !!active;

  // Optionally keep the screen on during a workout (off by default: a phone in a
  // pocket with the screen on gets accidental taps).
  useEffect(() => {
    if (!inWorkout || !keepScreenOn) return;
    activateKeepAwakeAsync(KEEP_AWAKE_TAG).catch(() => {});
    return () => {
      deactivateKeepAwake(KEEP_AWAKE_TAG).catch(() => {});
    };
  }, [inWorkout, keepScreenOn]);

  useEffect(() => {
    if (!inWorkout) return;
    setAudioModeAsync(DUCKING).catch(() => {});
    prepareNotifications();
    return () => {
      cancelScheduled();
      if (trackPlaying.current) {
        trackPlaying.current = false;
        stop(backgroundTrack);
      }
    };
  }, [inWorkout, backgroundTrack]);

  /** Stop the background track, lower the music, buzz and ding: once per rest. */
  const alert = useRef<(endsAt: string) => Promise<void>>(async () => {});
  alert.current = async (endsAt: string) => {
    if (alerted.current === endsAt) return;
    alerted.current = endsAt;
    if (trackPlaying.current) {
      trackPlaying.current = false;
      stop(backgroundTrack);
    }
    Vibration.vibrate(Platform.OS === 'android' ? [0, 400, 200, 400] : 400);
    try {
      await setAudioModeAsync(DUCKING);
      await ding.seekTo(0);
      ding.play();
    } catch {
      // No sound available; the vibration still happened.
    }
  };

  // Screen on: a plain timer.
  useEffect(() => {
    if (!rest) return;
    const ms = new Date(rest.endsAt).getTime() - Date.now();
    if (ms < -LATE_LIMIT_MS) return;
    const timer = setTimeout(
      () => {
        // A timer that was paused while locked fires on unlock: too late to be useful.
        if (Date.now() - new Date(rest.endsAt).getTime() > LATE_LIMIT_MS) return;
        if (AppState.currentState !== 'active') return; // the background track handles it
        alert.current(rest.endsAt);
      },
      Math.max(0, ms),
    );
    return () => clearTimeout(timer);
  }, [rest]);

  // Locked: the background track's position updates still arrive; hand over
  // to the ducked ding just before the track's own ding would play.
  useEffect(() => {
    const sub = backgroundTrack.addListener('playbackStatusUpdate', (status) => {
      const current = latestRest.current;
      if (!trackPlaying.current || !current) return;
      if (status.currentTime >= BACKGROUND_SILENCE_S - HANDOVER_S) alert.current(current.endsAt);
    });
    return () => sub.remove();
  }, [backgroundTrack]);

  // When the phone locks, start the background track (keeps the app running and
  // is the fallback ding) and a silent notification (fallback vibration).
  useEffect(() => {
    async function startTrack(secondsLeft: number) {
      if (trackPlaying.current || secondsLeft <= 0 || secondsLeft > BACKGROUND_SILENCE_S) return;
      trackPlaying.current = true;
      try {
        await setAudioModeAsync(MIXING);
        await backgroundTrack.seekTo(BACKGROUND_SILENCE_S - secondsLeft);
        backgroundTrack.play();
      } catch {
        trackPlaying.current = false;
      }
    }

    const sub = AppState.addEventListener('change', (next) => {
      const current = latestRest.current;
      // iOS goes 'inactive' first when locking; start then, while we still may.
      if ((next === 'inactive' || next === 'background') && current) {
        const left = restRemaining(current);
        startTrack(left);
        if (next === 'background') scheduleRestOver(left);
      }
      if (next === 'active') {
        if (current && restRemaining(current) === 0) alerted.current = current.endsAt;
        if (trackPlaying.current) {
          trackPlaying.current = false;
          stop(backgroundTrack);
        }
        setAudioModeAsync(DUCKING).catch(() => {});
        cancelScheduled();
      }
    });
    return () => sub.remove();
  }, [backgroundTrack]);

  return null;
}
