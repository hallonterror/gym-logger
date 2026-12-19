import { useState } from 'react';
import { ActivityIndicator, ScrollView, StyleSheet, Switch, Text, View } from 'react-native';

import { Unit } from '@/domain/units';
import { useStore } from '@/store/StoreProvider';
import { signInSupported, useMicrosoftSignIn } from '@/sync/auth';
import { useSync } from '@/sync/SyncProvider';
import { Button, Segmented } from '@/ui/components';
import { Screen } from '@/ui/Screen';
import { THEME_OPTIONS } from '@/ui/theme';
import { Palette, space, useThemed } from '@/ui/theme';

const UNITS: { value: Unit; label: string }[] = [
  { value: 'kg', label: 'Kilograms' },
  { value: 'lb', label: 'Pounds' },
];

function timeAgo(date: Date): string {
  const seconds = Math.round((Date.now() - date.getTime()) / 1000);
  if (seconds < 60) return 'just now';
  const minutes = Math.round(seconds / 60);
  if (minutes < 60) return `${minutes} min ago`;
  return date.toLocaleString();
}

function OneDriveSection() {
  const { colors, styles } = useThemed(makeStyles);
  const sync = useSync();
  const { ready, signIn } = useMicrosoftSignIn();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string>();

  async function onSignIn() {
    setBusy(true);
    setError(undefined);
    try {
      const account = await signIn();
      if (account) sync.signedIn(account);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  const shownError = error ?? sync.error;

  return (
    <View style={styles.section}>
      <Text style={styles.heading}>OneDrive sync</Text>
      <Text style={styles.body}>
        Exercises, workouts and your log are kept in OneDrive under Apps/Gym Logger, so every device
        you sign in on sees the same data. The app still works offline.
      </Text>
      {sync.account ? (
        <>
          <Text style={styles.body}>
            Signed in as <Text style={{ fontWeight: '600' }}>{sync.account}</Text>
          </Text>
          <View style={styles.statusRow}>
            {sync.syncing ? <ActivityIndicator size="small" /> : null}
            <Text style={styles.muted}>
              {sync.syncing
                ? 'Syncing…'
                : sync.lastSyncAt
                  ? `Last synced ${timeAgo(sync.lastSyncAt)}`
                  : 'Not synced yet'}
            </Text>
          </View>
          <Button title="Sync now" onPress={sync.syncNow} disabled={sync.syncing} />
          <Button title="Sign out" kind="plain" onPress={sync.signOut} />
        </>
      ) : signInSupported ? (
        <Button
          title={busy ? 'Signing in…' : 'Sign in with Microsoft'}
          onPress={onSignIn}
          disabled={!ready || busy}
        />
      ) : (
        <Text style={styles.muted}>
          Signing in doesn’t work inside Expo Go. Use the web preview or the installed app.
        </Text>
      )}
      {shownError ? <Text style={styles.error}>{shownError}</Text> : null}
    </View>
  );
}

export default function Settings() {
  const { colors, styles } = useThemed(makeStyles);
  const { state, dispatch } = useStore();
  return (
    <Screen title="Settings" back>
      <ScrollView contentContainerStyle={{ paddingHorizontal: space.l, paddingBottom: space.xl }}>
        <Segmented
          label="Units"
          options={UNITS}
          value={state.settings.unit}
          onChange={(unit) => dispatch({ type: 'updateSettings', settings: { unit } })}
        />
        <Segmented
          label="Theme"
          options={THEME_OPTIONS}
          value={state.settings.theme}
          onChange={(theme) => dispatch({ type: 'updateSettings', settings: { theme } })}
        />
        <Text style={styles.muted}>
          Weights are stored exactly and only shown in the chosen unit, so switching back and forth
          loses nothing.
        </Text>
        <View style={styles.switchRow}>
          <View style={{ flex: 1 }}>
            <Text style={styles.heading}>Keep screen on during workouts</Text>
            <Text style={styles.muted}>
              Off: the phone locks as usual and a notification tells you when rest is over.
            </Text>
          </View>
          <Switch
            value={state.settings.keepScreenOn}
            onValueChange={(keepScreenOn) =>
              dispatch({ type: 'updateSettings', settings: { keepScreenOn } })
            }
          />
        </View>
        <OneDriveSection />
      </ScrollView>
    </Screen>
  );
}

const makeStyles = (colors: Palette) =>
  StyleSheet.create({
    section: {
      marginTop: space.xl,
      backgroundColor: colors.card,
      borderRadius: 10,
      padding: space.l,
    },
    heading: { fontSize: 17, fontWeight: '600', color: colors.text, marginBottom: space.s },
    body: { color: colors.text, marginBottom: space.s, lineHeight: 20 },
    muted: { color: colors.muted },
    statusRow: { flexDirection: 'row', alignItems: 'center', gap: space.s, marginBottom: space.s },
    error: { color: colors.danger, marginTop: space.s },
    switchRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: space.m,
      marginTop: space.xl,
      backgroundColor: colors.card,
      borderRadius: 10,
      padding: space.l,
    },
  });
