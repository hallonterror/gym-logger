import { router } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { entryOutcome, formatSets, totalVolume } from '@/domain/log';
import { sessionVolume } from '@/domain/progression';
import { finishedNewestFirst, nextWorkout } from '@/domain/schedule';
import { Session } from '@/domain/types';
import { formatVolume, formatWeight } from '@/domain/units';
import { rotation } from '@/store/reducer';
import { useStore } from '@/store/StoreProvider';
import { Screen } from '@/ui/Screen';
import { Palette, space, useThemed } from '@/ui/theme';

const outcomeColor = (colors: Palette) => ({
  success: colors.success,
  missed: colors.danger,
  skipped: colors.muted,
});

function when(session: Session): string {
  const start = new Date(session.startedAt);
  const date = start.toLocaleDateString(undefined, {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
  });
  if (!session.finishedAt) return date;
  const minutes = Math.round((new Date(session.finishedAt).getTime() - start.getTime()) / 60000);
  return minutes > 0 ? `${date} · ${minutes} min` : date;
}

export default function Log() {
  const { colors, styles } = useThemed(makeStyles);
  const { state, sessions } = useStore();
  const { unit } = state.settings;
  const finished = finishedNewestFirst(sessions);
  const workouts = new Map(state.workouts.map((w) => [w.id, w]));
  const exercises = new Map(state.exercises.map((e) => [e.id, e]));
  const next = nextWorkout(rotation(state), sessions);

  return (
    <Screen title="Log" back>
      <ScrollView contentContainerStyle={styles.content}>
        <View style={[styles.card, styles.total]}>
          <Text style={styles.totalLabel}>TOTAL LIFTED</Text>
          <Text style={styles.totalValue}>{formatVolume(totalVolume(sessions), unit)}</Text>
          <Text style={styles.totalMeta}>
            {finished.length} workout{finished.length === 1 ? '' : 's'}
            {next ? ` · next up: ${next.name}` : ''}
          </Text>
        </View>

        <Pressable style={[styles.card, styles.row]} onPress={() => router.push('/progress')}>
          <Text style={[styles.name, { flex: 1 }]}>Progress</Text>
          <Text style={styles.muted}>Volume and weights over time ›</Text>
        </Pressable>

        {finished.length === 0 ? (
          <Text style={styles.empty}>Finished workouts show up here.</Text>
        ) : null}

        {finished.map((s, i) => (
          <Pressable
            key={s.id}
            style={[styles.card, i === 0 && styles.lastCard]}
            onPress={() => router.push({ pathname: '/log/[id]', params: { id: s.id } })}
          >
            <View style={styles.row}>
              <Text style={styles.name}>{workouts.get(s.workoutId)?.name ?? 'Workout'}</Text>
              {i === 0 ? <Text style={styles.badge}>LAST</Text> : null}
              <Text style={styles.volume}>{formatVolume(sessionVolume(s), unit)}</Text>
            </View>
            <Text style={styles.muted}>{when(s)}</Text>
            {s.entries.map((e) => {
              const outcome = entryOutcome(e);
              return (
                <View key={e.exerciseId} style={styles.entry}>
                  <View style={[styles.dot, { backgroundColor: outcomeColor(colors)[outcome] }]} />
                  <Text style={styles.entryName} numberOfLines={1}>
                    {exercises.get(e.exerciseId)?.name ?? 'Deleted exercise'}
                  </Text>
                  <Text style={styles.entryWeight}>{formatWeight(e.weight, unit)}</Text>
                  <Text style={[styles.entrySets, { color: outcomeColor(colors)[outcome] }]}>
                    {formatSets(e)}
                  </Text>
                </View>
              );
            })}
          </Pressable>
        ))}
      </ScrollView>
    </Screen>
  );
}

const makeStyles = (colors: Palette) =>
  StyleSheet.create({
    content: { paddingHorizontal: space.l, paddingBottom: space.xl, gap: space.m },
    card: { backgroundColor: colors.card, borderRadius: 10, padding: space.l },
    lastCard: { borderWidth: 2, borderColor: colors.accent },
    total: { backgroundColor: colors.inverse },
    totalLabel: { color: colors.onInverseMuted, fontSize: 12, fontWeight: '700', letterSpacing: 1 },
    totalValue: { color: colors.onInverse, fontSize: 34, fontWeight: '800', marginTop: space.xs },
    totalMeta: { color: colors.onInverseMuted, marginTop: space.xs },
    empty: { color: colors.muted, textAlign: 'center', marginTop: space.xl },
    row: { flexDirection: 'row', alignItems: 'center', gap: space.s },
    name: { fontSize: 18, fontWeight: '700', color: colors.text },
    badge: {
      color: colors.onAccent,
      backgroundColor: colors.accent,
      fontSize: 11,
      fontWeight: '700',
      paddingHorizontal: 6,
      paddingVertical: 2,
      borderRadius: 4,
      overflow: 'hidden',
    },
    volume: { marginLeft: 'auto', fontSize: 16, fontWeight: '600', color: colors.text },
    muted: { color: colors.muted, marginTop: 2 },
    entry: { flexDirection: 'row', alignItems: 'center', gap: space.s, marginTop: space.s },
    dot: { width: 8, height: 8, borderRadius: 4 },
    entryName: { flex: 1, color: colors.text },
    entryWeight: { color: colors.text, fontVariant: ['tabular-nums'] },
    entrySets: { minWidth: 84, textAlign: 'right', fontVariant: ['tabular-nums'] },
  });
