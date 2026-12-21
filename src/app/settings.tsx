import { useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  View,
} from 'react-native';

import {
  backupFileName,
  BackupError,
  createBackup,
  mergeBackup,
  readBackup,
  summarizeImport,
} from '@/domain/backup';
import { Unit } from '@/domain/units';
import { pickBackup, saveBackup } from '@/store/backupFiles';
import { useStore } from '@/store/StoreProvider';
import { signInSupported, useMicrosoftSignIn } from '@/sync/auth';
import { useSync } from '@/sync/SyncProvider';
import { Button, Segmented } from '@/ui/components';
import { confirm } from '@/ui/confirm';
import { Screen } from '@/ui/Screen';
import { resolveTheme, THEME_OPTIONS, ThemeSetting } from '@/ui/theme';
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

/** Theme chips with a swatch of each theme's background and accent. */
function ThemePicker({
  value,
  onChange,
}: {
  value: ThemeSetting;
  onChange: (theme: ThemeSetting) => void;
}) {
  const { colors, styles } = useThemed(makeStyles);
  return (
    <View style={{ marginBottom: space.l }}>
      <Text style={styles.label}>Theme · this device</Text>
      <View style={styles.chips}>
        {THEME_OPTIONS.map((o) => {
          const selected = o.value === value;
          const preview = o.value === 'system' ? null : resolveTheme(o.value, false);
          return (
            <Pressable
              key={o.value}
              accessibilityRole="button"
              accessibilityState={{ selected }}
              onPress={() => onChange(o.value)}
              style={[styles.chip, selected && { borderColor: colors.accent, borderWidth: 2 }]}
            >
              {preview ? (
                <View style={[styles.swatch, { backgroundColor: preview.bg }]}>
                  <View style={[styles.swatchDot, { backgroundColor: preview.accent }]} />
                </View>
              ) : (
                <View style={styles.swatchSplit}>
                  <View style={{ flex: 1, backgroundColor: resolveTheme('light', false).bg }} />
                  <View style={{ flex: 1, backgroundColor: resolveTheme('dark', false).bg }} />
                </View>
              )}
              <Text style={[styles.chipText, selected && { fontWeight: '700' }]}>{o.label}</Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

/** Export everything as a zip, or import one: for moving phones without OneDrive. */
function BackupSection() {
  const { styles } = useThemed(makeStyles);
  const { state, sessions, dispatch, mergeRemoteSessions } = useStore();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ text: string; error?: boolean }>();

  async function exportData() {
    setBusy(true);
    setMessage(undefined);
    try {
      await saveBackup(createBackup(state, sessions), backupFileName());
    } catch (e) {
      setMessage({ text: (e as Error).message, error: true });
    } finally {
      setBusy(false);
    }
  }

  async function importData() {
    setMessage(undefined);
    try {
      const bytes = await pickBackup();
      if (!bytes) return;
      const backup = readBackup(bytes);
      const s = summarizeImport({ state, sessions }, backup);
      const ok = await confirm(
        'Import this backup?',
        `It has ${s.exercises} exercises, ${s.workouts} workouts and ${s.totalSessions} logged workouts ` +
          `(${s.newSessions} new to this device). It is merged with what's here: nothing is deleted, and ` +
          'where both have the same item, the most recently changed one is kept.',
        'Import',
      );
      if (!ok) return;
      const merged = mergeBackup({ state, sessions }, backup);
      dispatch({ type: 'mergeRemote', state: merged.state });
      mergeRemoteSessions(merged.sessions);
      setMessage({
        text:
          `Imported: ${s.newSessions} new logged workouts` +
          (backup.badLines.length ? ` (${backup.badLines.length} unreadable lines skipped)` : '') +
          '.',
      });
    } catch (e) {
      setMessage({
        text: e instanceof BackupError ? e.message : `Import failed: ${(e as Error).message}`,
        error: true,
      });
    }
  }

  return (
    <View style={styles.section}>
      <Text style={styles.heading}>Backup</Text>
      <Text style={styles.body}>
        Save all exercises, workouts and your log as a zip file, for example to move to another
        phone without OneDrive. Importing merges a backup into what's on this device.
      </Text>
      <Button title={busy ? 'Preparing…' : 'Export data'} onPress={exportData} disabled={busy} />
      <Button title="Import data" kind="plain" onPress={importData} />
      {message ? (
        <Text style={message.error ? styles.error : styles.muted}>{message.text}</Text>
      ) : null}
    </View>
  );
}

export default function Settings() {
  const { colors, styles } = useThemed(makeStyles);
  const { state, dispatch, device, updateDevice } = useStore();
  return (
    <Screen title="Settings" back>
      <ScrollView contentContainerStyle={{ paddingHorizontal: space.l, paddingBottom: space.xl }}>
        <Segmented
          label="Units"
          options={UNITS}
          value={state.settings.unit}
          onChange={(unit) => dispatch({ type: 'updateSettings', settings: { unit } })}
        />
        <ThemePicker value={device.theme} onChange={(theme) => updateDevice({ theme })} />
        <Text style={styles.muted}>
          Weights are stored exactly and only shown in the chosen unit, so switching back and forth
          loses nothing.
        </Text>
        <View style={styles.switchRow}>
          <View style={{ flex: 1 }}>
            <Text style={styles.heading}>Keep screen on during workouts</Text>
            <Text style={styles.muted}>This device only.</Text>
            <Text style={styles.muted}>
              Off: the phone locks as usual and a notification tells you when rest is over.
            </Text>
          </View>
          <Switch
            value={device.keepScreenOn}
            onValueChange={(keepScreenOn) => updateDevice({ keepScreenOn })}
          />
        </View>
        <OneDriveSection />
        <BackupSection />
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
    label: { color: colors.muted, fontSize: 13, marginBottom: space.xs },
    chips: { flexDirection: 'row', flexWrap: 'wrap', gap: space.s },
    chip: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: space.s,
      backgroundColor: colors.card,
      borderRadius: 18,
      borderWidth: StyleSheet.hairlineWidth,
      borderColor: colors.border,
      paddingVertical: space.s,
      paddingHorizontal: space.m,
    },
    chipText: { color: colors.text, fontSize: 15 },
    swatch: {
      width: 18,
      height: 18,
      borderRadius: 9,
      alignItems: 'center',
      justifyContent: 'center',
      borderWidth: StyleSheet.hairlineWidth,
      borderColor: colors.border,
    },
    swatchDot: { width: 8, height: 8, borderRadius: 4 },
    swatchSplit: {
      width: 18,
      height: 18,
      borderRadius: 9,
      overflow: 'hidden',
      flexDirection: 'row',
      borderWidth: StyleSheet.hairlineWidth,
      borderColor: colors.border,
    },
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
