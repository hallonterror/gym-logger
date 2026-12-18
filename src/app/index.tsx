import { router } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { nextWorkout } from '@/domain/schedule';
import { live } from '@/domain/sync';
import { Exercise, Workout } from '@/domain/types';
import { formatWeight, Unit } from '@/domain/units';
import { rotation } from '@/store/reducer';
import { useStore } from '@/store/StoreProvider';
import { Button } from '@/ui/components';
import { IconButton } from '@/ui/IconButton';
import { Screen } from '@/ui/Screen';
import { colors, space } from '@/ui/theme';

function summary(workout: Workout, exercises: Map<string, Exercise>, unit: Unit): string {
  return workout.exercises
    .map((x) => {
      const e = exercises.get(x.exerciseId);
      return e ? `${e.name} ${x.sets}×${x.reps} ${formatWeight(e.weight, unit)}` : null;
    })
    .filter(Boolean)
    .join(' · ');
}

export default function Home() {
  const { state, sessions, dispatch } = useStore();
  const { unit } = state.settings;
  const workouts = rotation(state);
  const exercises = new Map(live(state.exercises).map((e) => [e.id, e]));
  const next = nextWorkout(workouts, sessions);

  return (
    <Screen
      title="Gym Logger"
      action={{ label: 'Settings', onPress: () => router.push('/settings') }}
      footer={<Button title="New workout" onPress={() => router.push('/workout/new')} />}
    >
      <ScrollView contentContainerStyle={styles.content}>
        {next ? (
          <View style={[styles.card, styles.next]}>
            <Text style={styles.nextLabel}>NEXT UP</Text>
            <Text style={styles.nextName}>{next.name}</Text>
            <Text style={styles.nextMeta}>
              {summary(next, exercises, unit) || 'No exercises yet'}
            </Text>
          </View>
        ) : (
          <Text style={styles.empty}>
            Create a workout, like “A” with Squat, Bench press and Row, to get started.
          </Text>
        )}

        {workouts.length > 0 ? <Text style={styles.section}>Rotation</Text> : null}
        {workouts.map((w, i) => (
          <View key={w.id} style={[styles.card, styles.row]}>
            <Pressable
              style={{ flex: 1 }}
              onPress={() => router.push({ pathname: '/workout/[id]', params: { id: w.id } })}
            >
              <Text style={styles.name}>
                {w.name}
                {w.id === next?.id ? <Text style={styles.badge}> next</Text> : null}
              </Text>
              <Text style={styles.meta} numberOfLines={2}>
                {summary(w, exercises, unit) || 'No exercises yet'}
              </Text>
            </Pressable>
            <IconButton
              glyph="▲"
              label={`Move ${w.name} earlier`}
              disabled={i === 0}
              onPress={() => dispatch({ type: 'moveWorkout', id: w.id, by: -1 })}
            />
            <IconButton
              glyph="▼"
              label={`Move ${w.name} later`}
              disabled={i === workouts.length - 1}
              onPress={() => dispatch({ type: 'moveWorkout', id: w.id, by: 1 })}
            />
          </View>
        ))}

        <Pressable
          style={[styles.card, styles.row, { marginTop: space.l }]}
          onPress={() => router.push('/exercises')}
        >
          <Text style={[styles.name, { flex: 1 }]}>Exercises</Text>
          <Text style={styles.meta}>{exercises.size} ›</Text>
        </Pressable>
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: { paddingHorizontal: space.l, paddingBottom: space.l, gap: space.s },
  empty: { color: colors.muted, textAlign: 'center', marginVertical: space.xl },
  card: { backgroundColor: colors.card, borderRadius: 10, padding: space.l },
  row: { flexDirection: 'row', alignItems: 'center' },
  next: { backgroundColor: colors.accent, marginBottom: space.m },
  nextLabel: { color: '#cfe0f7', fontSize: 12, fontWeight: '700', letterSpacing: 1 },
  nextName: { color: '#fff', fontSize: 26, fontWeight: '700', marginTop: space.xs },
  nextMeta: { color: '#e6eefa', marginTop: space.xs, lineHeight: 20 },
  section: { color: colors.muted, fontSize: 13, fontWeight: '600', marginTop: space.s },
  name: { fontSize: 17, fontWeight: '600', color: colors.text },
  badge: { fontSize: 13, color: colors.accent, fontWeight: '600' },
  meta: { color: colors.muted, marginTop: 2 },
});
