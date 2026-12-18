import { setAudioModeAsync, useAudioPlayer } from 'expo-audio';
import { activateKeepAwakeAsync, deactivateKeepAwake } from 'expo-keep-awake';
import * as Notifications from 'expo-notifications';
import { useEffect, useRef } from 'react';
import { AppState, Platform, Vibration } from 'react-native';

import { restRemaining } from '@/domain/session';
import { useStore } from '@/store/StoreProvider';

const KEEP_AWAKE_TAG = 'workout';
const CHANNEL = 'rest-timer';
/** Don't ding for a rest that ran out longer ago than this (e.g. app was closed). */
const LATE_LIMIT_MS = 5000;
/**
 * assets/rest-alarm.m4a is this many seconds of silence followed by the chimes.
 * When the phone locks, it is started at (SILENCE − seconds left), so the chimes
 * play exactly when the rest is over, even though the app's code is paused.
 */
const BACKGROUND_SILENCE_S = 480;

const notificationsSupported = Platform.OS !== 'web';

if (notificationsSupported) {
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: true,
      shouldShowList: true,
      shouldPlaySound: true,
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
        sound: 'default',
      });
    }
    await Notifications.requestPermissionsAsync();
  } catch {
    // Not available here (e.g. some Expo Go setups); the in-app alarm still works.
  }
}

async function scheduleRestOver(seconds: number) {
  if (!notificationsSupported || seconds <= 0) return;
  try {
    await Notifications.scheduleNotificationAsync({
      content: { title: 'Rest over', body: 'Time for the next set', sound: 'default' },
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

/**
 * Lives at the app root so it works on every screen while a workout is in
 * progress: optionally keeps the screen on, buzzes and dings when a rest is over, and
 * leaves a notification for that moment if the app is in the background.
 */
export function RestAlarm() {
  const { active, state } = useStore();
  const keepScreenOn = state.settings.keepScreenOn;
  const player = useAudioPlayer(require('../../assets/ding.wav'));
  const backgroundPlayer = useAudioPlayer(require('../../assets/rest-alarm.m4a'));
  const backgroundPlaying = useRef(false);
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

  // Set up sound and notifications while a workout is in progress.
  useEffect(() => {
    if (!inWorkout) return;
    // Ding even with the ringer off, and over music: the music dips briefly
    // ("ducks") instead of being paused.
    setAudioModeAsync({
      playsInSilentMode: true,
      interruptionMode: 'duckOthers',
      interruptionModeAndroid: 'duckOthers',
    }).catch(() => {});
    prepareNotifications();
    return () => {
      cancelScheduled();
    };
  }, [inWorkout]);

  // Buzz and ding when the current rest runs out while the app is open.
  useEffect(() => {
    if (!rest) return;
    const ms = new Date(rest.endsAt).getTime() - Date.now();
    if (ms < -LATE_LIMIT_MS) return;
    const timer = setTimeout(
      () => {
        if (AppState.currentState !== 'active') return; // the notification covers it
        // Timers are paused while the phone is locked and fire on unlock: too late to be useful.
        if (Date.now() - new Date(rest.endsAt).getTime() > LATE_LIMIT_MS) return;
        Vibration.vibrate(Platform.OS === 'android' ? [0, 400, 200, 400] : 400);
        try {
          player.seekTo(0);
          player.play();
        } catch {
          // No sound available; the vibration still happened.
        }
      },
      Math.max(0, ms),
    );
    return () => clearTimeout(timer);
  }, [rest, player]);

  // When the phone locks, the app's timers stop. Two things take over:
  // background audio that ends in the chimes, and a notification as a fallback.
  useEffect(() => {
    async function startBackgroundAlarm(secondsLeft: number) {
      if (backgroundPlaying.current || secondsLeft <= 0 || secondsLeft > BACKGROUND_SILENCE_S) {
        return;
      }
      backgroundPlaying.current = true;
      try {
        // Mix rather than duck: ducking would lower the music for the whole silence.
        await setAudioModeAsync({
          playsInSilentMode: true,
          shouldPlayInBackground: true,
          interruptionMode: 'mixWithOthers',
          interruptionModeAndroid: 'duckOthers',
        });
        await backgroundPlayer.seekTo(BACKGROUND_SILENCE_S - secondsLeft);
        backgroundPlayer.play();
      } catch {
        backgroundPlaying.current = false;
      }
    }

    function stopBackgroundAlarm() {
      if (!backgroundPlaying.current) return;
      backgroundPlaying.current = false;
      try {
        backgroundPlayer.pause();
      } catch {
        // Already stopped.
      }
      setAudioModeAsync({
        playsInSilentMode: true,
        shouldPlayInBackground: false,
        interruptionMode: 'duckOthers',
        interruptionModeAndroid: 'duckOthers',
      }).catch(() => {});
    }

    const sub = AppState.addEventListener('change', (state) => {
      const current = latestRest.current;
      // iOS goes 'inactive' first when locking; start then, while we still may.
      if ((state === 'inactive' || state === 'background') && current) {
        const left = restRemaining(current);
        startBackgroundAlarm(left);
        if (state === 'background') scheduleRestOver(left);
      }
      if (state === 'active') {
        stopBackgroundAlarm();
        cancelScheduled();
      }
    });
    return () => sub.remove();
  }, [backgroundPlayer]);

  return null;
}
