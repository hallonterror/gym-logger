import { ScrollView, StyleSheet, Text, View } from 'react-native';

import { entryOutcome, formatSets, totalVolume, weeklyVolume } from '@/domain/log';
import { sessionVolume } from '@/domain/progression';
import { finishedNewestFirst, nextWorkout } from '@/domain/schedule';
import { Session } from '@/domain/types';
import { formatVolume, formatWeight, Unit } from '@/domain/units';
import { rotation } from '@/store/reducer';
import { useStore } from '@/store/StoreProvider';
import { Screen } from '@/ui/Screen';
import { colors, space } from '@/ui/theme';

const OUTCOME_COLOR = { success: colors.success, missed: colors.danger, skipped: colors.muted };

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

/** Bars for the last 8 weeks with workouts. */
function WeeklyBars({ weeks, unit }: { weeks: { week: string; volume: number }[]; unit: Unit }) {
  const shown = weeks.slice(-8);
  const max = Math.max(...shown.map((w) => w.volume), 1);
  return (
    <View>
      <View style={styles.bars}>
        {shown.map((w) => (
          <View key={w.week} style={styles.barColumn}>
            <View style={[styles.bar, { height: Math.max(4, (w.volume / max) * 64) }]} />
          </View>
        ))}
      </View>
      <View style={styles.bars}>
        {shown.map((w) => (
          <Text key={w.week} style={styles.barLabel}>
            {w.week.slice(5).replace('-', '/')}
          </Text>
        ))}
      </View>
      <Text style={styles.muted}>
        Per week · latest {formatVolume(shown[shown.length - 1]?.volume ?? 0, unit)}
      </Text>
    </View>
  );
}

export default function Log() {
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

        {finished.length > 1 ? (
          <View style={styles.card}>
            <WeeklyBars weeks={weeklyVolume(sessions)} unit={unit} />
          </View>
        ) : null}

        {finished.length === 0 ? (
          <Text style={styles.empty}>Finished workouts show up here.</Text>
        ) : null}

        {finished.map((s, i) => (
          <View key={s.id} style={[styles.card, i === 0 && styles.lastCard]}>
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
                  <View style={[styles.dot, { backgroundColor: OUTCOME_COLOR[outcome] }]} />
                  <Text style={styles.entryName} numberOfLines={1}>
                    {exercises.get(e.exerciseId)?.name ?? 'Deleted exercise'}
                  </Text>
                  <Text style={styles.entryWeight}>{formatWeight(e.weight, unit)}</Text>
                  <Text style={[styles.entrySets, { color: OUTCOME_COLOR[outcome] }]}>
                    {formatSets(e)}
                  </Text>
                </View>
              );
            })}
          </View>
        ))}
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: { paddingHorizontal: space.l, paddingBottom: space.xl, gap: space.m },
  card: { backgroundColor: colors.card, borderRadius: 10, padding: space.l },
  lastCard: { borderWidth: 2, borderColor: colors.accent },
  total: { backgroundColor: colors.text },
  totalLabel: { color: '#bbb', fontSize: 12, fontWeight: '700', letterSpacing: 1 },
  totalValue: { color: '#fff', fontSize: 34, fontWeight: '800', marginTop: space.xs },
  totalMeta: { color: '#ddd', marginTop: space.xs },
  empty: { color: colors.muted, textAlign: 'center', marginTop: space.xl },
  row: { flexDirection: 'row', alignItems: 'center', gap: space.s },
  name: { fontSize: 18, fontWeight: '700', color: colors.text },
  badge: {
    color: '#fff',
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
  bars: { flexDirection: 'row', alignItems: 'flex-end', gap: space.s },
  barColumn: { flex: 1, alignItems: 'center' },
  bar: { width: '70%', backgroundColor: colors.accent, borderRadius: 3 },
  barLabel: { flex: 1, textAlign: 'center', fontSize: 11, color: colors.muted, marginTop: 4 },
});
