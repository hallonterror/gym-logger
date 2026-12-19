import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { totalVolume } from '@/domain/log';
import { exerciseProgress, granularity, Range, RANGES, volumeBuckets } from '@/domain/progress';
import { live } from '@/domain/sync';
import { formatVolume, formatWeight } from '@/domain/units';
import { useStore } from '@/store/StoreProvider';
import { Segmented } from '@/ui/components';
import { Screen } from '@/ui/Screen';
import { Sparkline } from '@/ui/Sparkline';
import { Palette, space, useThemed } from '@/ui/theme';
import { VolumeChart } from '@/ui/VolumeChart';

export default function Progress() {
  const { colors, styles } = useThemed(makeStyles);
  const { state, sessions } = useStore();
  const { unit } = state.settings;
  const [range, setRange] = useState<Range>('quarter');
  const now = new Date();
  const buckets = volumeBuckets(sessions, range, now);
  const inRangeVolume = buckets.reduce((sum, b) => sum + b.volume, 0);
  const workouts = buckets.reduce((n, b) => n + b.workouts, 0);
  const exercises = exerciseProgress(live(state.exercises), sessions, range, now);
  const per = { workout: 'per workout', week: 'per week', month: 'per month' }[granularity(range)];

  return (
    <Screen title="Progress" back>
      <ScrollView contentContainerStyle={styles.content}>
        <Segmented options={RANGES} value={range} onChange={setRange} />

        <View style={styles.card}>
          <View style={styles.totals}>
            <View style={{ flex: 1 }}>
              <Text style={styles.label}>IN THIS PERIOD</Text>
              <Text style={styles.big}>{formatVolume(inRangeVolume, unit)}</Text>
              <Text style={styles.muted}>
                {workouts} workout{workouts === 1 ? '' : 's'}
              </Text>
            </View>
            <View style={{ alignItems: 'flex-end' }}>
              <Text style={styles.label}>ALL TIME</Text>
              <Text style={styles.medium}>{formatVolume(totalVolume(sessions), unit)}</Text>
            </View>
          </View>
          <VolumeChart buckets={buckets} kind={granularity(range)} unit={unit} />
          <Text style={styles.muted}>Volume {per}</Text>
        </View>

        <Text style={styles.section}>Exercises</Text>
        {exercises.map(({ exercise, points, change }) => (
          <Pressable
            key={exercise.id}
            style={[styles.card, styles.row]}
            onPress={() =>
              router.push({ pathname: '/exercise/[id]', params: { id: exercise.id, range } })
            }
          >
            <View style={{ flex: 1 }}>
              <Text style={styles.name} numberOfLines={1}>
                {exercise.name}
              </Text>
              <Text style={styles.muted}>
                {points.length === 0
                  ? 'Not done in this period'
                  : `${points.length} workout${points.length === 1 ? '' : 's'}`}
              </Text>
            </View>
            <Sparkline values={points.map((p) => p.weight)} />
            <View style={styles.weightCol}>
              <Text style={styles.weight}>{formatWeight(exercise.weight, unit)}</Text>
              {change !== undefined && change !== 0 ? (
                <Text style={[styles.change, change < 0 && { color: colors.danger }]}>
                  {change > 0 ? '+' : '−'}
                  {formatWeight(Math.abs(change), unit)}
                </Text>
              ) : null}
            </View>
          </Pressable>
        ))}
      </ScrollView>
    </Screen>
  );
}

const makeStyles = (colors: Palette) =>
  StyleSheet.create({
    content: { paddingHorizontal: space.l, paddingBottom: space.xl, gap: space.s },
    card: { backgroundColor: colors.card, borderRadius: 10, padding: space.l },
    totals: { flexDirection: 'row', alignItems: 'flex-start', marginBottom: space.m },
    label: { color: colors.muted, fontSize: 12, fontWeight: '700', letterSpacing: 1 },
    big: { fontSize: 30, fontWeight: '800', color: colors.text, marginTop: 2 },
    medium: { fontSize: 18, fontWeight: '700', color: colors.text, marginTop: 2 },
    muted: { color: colors.muted, marginTop: 2 },
    section: { color: colors.muted, fontSize: 13, fontWeight: '600', marginTop: space.m },
    row: { flexDirection: 'row', alignItems: 'center', gap: space.m },
    name: { fontSize: 17, fontWeight: '600', color: colors.text },
    weightCol: { alignItems: 'flex-end', minWidth: 72 },
    weight: { fontSize: 16, fontWeight: '600', color: colors.text },
    change: { color: colors.success, fontWeight: '600', marginTop: 2 },
  });
