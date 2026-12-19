import { router, useLocalSearchParams } from 'expo-router';
import { ScrollView, StyleSheet, Text, View } from 'react-native';

import { entryOutcome, repsDone } from '@/domain/log';
import { entryVolume, sessionVolume } from '@/domain/progression';
import { formatVolume, formatWeight } from '@/domain/units';
import { useStore } from '@/store/StoreProvider';
import { Button } from '@/ui/components';
import { confirm } from '@/ui/confirm';
import { Screen } from '@/ui/Screen';
import { Palette, space, useThemed } from '@/ui/theme';

export default function LoggedWorkout() {
  const { colors, styles } = useThemed(makeStyles);
  const { id } = useLocalSearchParams<{ id: string }>();
  const { state, sessions, deleteSession } = useStore();
  const { unit } = state.settings;
  const session = sessions.find((s) => s.id === id && !s.deletedAt);

  if (!session) {
    return (
      <Screen title="Workout" back>
        <Text style={[styles.muted, { padding: space.l }]}>
          This workout is no longer in the log.
        </Text>
      </Screen>
    );
  }

  const name = state.workouts.find((w) => w.id === session.workoutId)?.name ?? 'Workout';
  const exercises = new Map(state.exercises.map((e) => [e.id, e]));
  const start = new Date(session.startedAt);
  const minutes = session.finishedAt
    ? Math.round((new Date(session.finishedAt).getTime() - start.getTime()) / 60000)
    : 0;

  async function remove() {
    const ok = await confirm(
      `Delete ${name} from ${start.toLocaleDateString()}?`,
      'It is removed from the log, totals and graphs on all your devices. Exercise weights stay as they are.',
      'Delete',
      true,
    );
    if (!ok) return;
    deleteSession(session!.id);
    router.back();
  }

  return (
    <Screen title={name} back>
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.card}>
          <Text style={styles.date}>
            {start.toLocaleDateString(undefined, {
              weekday: 'long',
              day: 'numeric',
              month: 'long',
              year: 'numeric',
            })}
          </Text>
          <Text style={styles.muted}>
            {start.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' })}
            {minutes > 0 ? ` · ${minutes} min` : ''} · lifted{' '}
            {formatVolume(sessionVolume(session), unit)}
          </Text>
        </View>

        {session.entries.map((e) => {
          const outcome = entryOutcome(e);
          return (
            <View key={e.exerciseId} style={styles.card}>
              <View style={styles.row}>
                <Text style={styles.name} numberOfLines={1}>
                  {exercises.get(e.exerciseId)?.name ?? 'Deleted exercise'}
                </Text>
                <Text style={styles.weight}>{formatWeight(e.weight, unit)}</Text>
              </View>
              <View style={styles.sets}>
                {e.sets.map((set, i) => {
                  const reps = repsDone(set);
                  const bg =
                    set.state === 'done'
                      ? colors.success
                      : set.state === 'failed'
                        ? colors.danger
                        : colors.bg;
                  return (
                    <View
                      key={i}
                      style={[
                        styles.set,
                        { backgroundColor: bg },
                        set.state === 'pending' && styles.setPending,
                      ]}
                    >
                      <Text
                        style={[
                          styles.setText,
                          set.state !== 'pending' && { color: colors.onStatus },
                        ]}
                      >
                        {reps ?? '–'}
                      </Text>
                    </View>
                  );
                })}
              </View>
              <Text style={styles.muted}>
                {outcome === 'success'
                  ? 'All sets done'
                  : outcome === 'missed'
                    ? 'Missed reps'
                    : 'Not done'}{' '}
                · {formatVolume(entryVolume(e), unit)}
              </Text>
            </View>
          );
        })}

        <Button title="Delete workout" kind="plainDanger" onPress={remove} />
      </ScrollView>
    </Screen>
  );
}

const makeStyles = (colors: Palette) =>
  StyleSheet.create({
    content: { paddingHorizontal: space.l, paddingBottom: space.xl, gap: space.m },
    card: { backgroundColor: colors.card, borderRadius: 10, padding: space.l },
    date: { fontSize: 17, fontWeight: '600', color: colors.text },
    muted: { color: colors.muted, marginTop: space.xs },
    row: { flexDirection: 'row', alignItems: 'center', marginBottom: space.m },
    name: { flex: 1, fontSize: 17, fontWeight: '600', color: colors.text },
    weight: { fontSize: 17, fontWeight: '600', color: colors.text },
    sets: { flexDirection: 'row', flexWrap: 'wrap', gap: space.s, marginBottom: space.xs },
    set: {
      width: 36,
      height: 36,
      borderRadius: 18,
      alignItems: 'center',
      justifyContent: 'center',
    },
    setPending: { borderWidth: 2, borderColor: colors.border },
    setText: { fontSize: 15, fontWeight: '700', color: colors.text },
  });
