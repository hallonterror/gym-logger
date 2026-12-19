import { router } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { entryVolume, isEntrySuccessful, sessionVolume } from '@/domain/progression';
import { applyDeload, deloadSuggestions } from '@/domain/deload';
import { totalVolume } from '@/domain/log';
import { finishedNewestFirst, nextWorkout } from '@/domain/schedule';
import { pendingSets, startSession } from '@/domain/session';
import { live } from '@/domain/sync';
import { Exercise, Session, Workout } from '@/domain/types';
import { formatVolume, formatWeight, Unit } from '@/domain/units';
import { rotation } from '@/store/reducer';
import { RestBar } from '@/rest/RestBar';
import { useStore } from '@/store/StoreProvider';
import { Button } from '@/ui/components';
import { confirm } from '@/ui/confirm';
import { IconButton } from '@/ui/IconButton';
import { Screen } from '@/ui/Screen';
import { Palette, space, useThemed } from '@/ui/theme';

function summary(workout: Workout, exercises: Map<string, Exercise>, unit: Unit): string {
  return workout.exercises
    .map((x) => {
      const e = exercises.get(x.exerciseId);
      return e ? `${e.name} ${x.sets}×${x.reps} ${formatWeight(e.weight, unit)}` : null;
    })
    .filter(Boolean)
    .join(' · ');
}

function day(iso: string): string {
  const date = new Date(iso);
  const days = Math.floor((Date.now() - date.getTime()) / 86_400_000);
  if (days === 0) return 'today';
  if (days === 1) return 'yesterday';
  if (days < 7) return `${days} days ago`;
  return date.toLocaleDateString();
}

function LastWorkout({
  session,
  workouts,
  exercises,
  unit,
}: {
  session: Session;
  workouts: Map<string, Workout>;
  exercises: Map<string, Exercise>;
  unit: Unit;
}) {
  const { colors, styles } = useThemed(makeStyles);
  const raised = session.entries.filter((e) => isEntrySuccessful(e) && entryVolume(e) > 0);
  return (
    <Pressable style={styles.card} onPress={() => router.push('/log')}>
      <Text style={styles.section}>LAST WORKOUT</Text>
      <Text style={styles.name}>
        {workouts.get(session.workoutId)?.name ?? 'Workout'} · {day(session.startedAt)}
      </Text>
      <Text style={styles.meta}>Lifted {formatVolume(sessionVolume(session), unit)}</Text>
      {raised.map((e) => {
        const exercise = exercises.get(e.exerciseId);
        return exercise ? (
          <Text key={e.exerciseId} style={styles.raised}>
            ↑ {exercise.name}: {formatWeight(e.weight, unit)} →{' '}
            {formatWeight(e.weight + exercise.increment, unit)}
          </Text>
        ) : null;
      })}
    </Pressable>
  );
}

export default function Home() {
  const { colors, styles } = useThemed(makeStyles);
  const { state, sessions, dispatch, active, setActive } = useStore();
  const { unit } = state.settings;
  const workouts = rotation(state);
  const exercises = new Map(live(state.exercises).map((e) => [e.id, e]));
  const next = nextWorkout(workouts, sessions);
  const last = finishedNewestFirst(sessions)[0];
  const activeWorkout = active && state.workouts.find((w) => w.id === active.workoutId);

  async function discardActive() {
    const ok = await confirm(
      'Discard workout?',
      'Nothing from this workout is logged and no weights change.',
      'Discard',
      true,
      'Keep going',
    );
    if (ok) setActive(null);
  }

  async function start(workout: Workout) {
    const list = [...exercises.values()];
    let session = startSession(workout, list);
    const suggestions = deloadSuggestions(workout, list, sessions);
    if (suggestions.length > 0) {
      const lines = suggestions.map(
        (s) =>
          `${exercises.get(s.exerciseId)?.name}: ${formatWeight(s.from, unit)} → ${formatWeight(s.to, unit)} (${s.days} days)`,
      );
      const lower = await confirm(
        'Long break: lower the weights?',
        `${lines.join('\n')}\n\nEasing back in lowers the risk of failing sets. The weights go up again from there as usual.`,
        'Lower weights',
        false,
        'Keep weights',
      );
      if (lower) session = applyDeload(session, suggestions);
    }
    setActive(session);
    router.push('/session');
  }

  return (
    <Screen
      title="Gym Logger"
      action={{ label: 'Settings', onPress: () => router.push('/settings') }}
      footer={<Button title="New workout" onPress={() => router.push('/workout/new')} />}
    >
      <ScrollView contentContainerStyle={styles.content}>
        {active ? (
          <View style={[styles.card, styles.next]}>
            <Text style={styles.nextLabel}>IN PROGRESS</Text>
            <Text style={styles.nextName}>{activeWorkout?.name ?? 'Workout'}</Text>
            <Text style={styles.nextMeta}>{pendingSets(active)} sets left</Text>
            <View style={{ marginTop: space.m }}>
              <RestBar />
            </View>
            <View style={styles.activeButtons}>
              <Pressable
                accessibilityRole="button"
                style={[styles.startButton, { flex: 2 }]}
                onPress={() => router.push('/session')}
              >
                <Text style={styles.startText}>Continue</Text>
              </Pressable>
              <Pressable
                accessibilityRole="button"
                style={[styles.discardButton, { flex: 1 }]}
                onPress={discardActive}
              >
                <Text style={styles.discardText}>Discard</Text>
              </Pressable>
            </View>
          </View>
        ) : next ? (
          <View style={[styles.card, styles.next]}>
            <Text style={styles.nextLabel}>NEXT UP</Text>
            <Text style={styles.nextName}>{next.name}</Text>
            <Text style={styles.nextMeta}>
              {summary(next, exercises, unit) || 'No exercises yet'}
            </Text>
            <Pressable
              accessibilityRole="button"
              style={styles.startButton}
              onPress={() => start(next)}
            >
              <Text style={styles.startText}>Start {next.name}</Text>
            </Pressable>
          </View>
        ) : (
          <Text style={styles.empty}>
            Create a workout, like “A” with Squat, Bench press and Row, to get started.
          </Text>
        )}

        {last ? (
          <LastWorkout
            session={last}
            workouts={new Map(state.workouts.map((w) => [w.id, w]))}
            exercises={exercises}
            unit={unit}
          />
        ) : null}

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
            {!active ? (
              <IconButton glyph="▶" label={`Start ${w.name}`} onPress={() => start(w)} />
            ) : null}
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
          onPress={() => router.push('/log')}
        >
          <Text style={[styles.name, { flex: 1 }]}>Log</Text>
          <Text style={styles.meta}>
            {finishedNewestFirst(sessions).length} · {formatVolume(totalVolume(sessions), unit)} ›
          </Text>
        </Pressable>
        <Pressable style={[styles.card, styles.row]} onPress={() => router.push('/progress')}>
          <Text style={[styles.name, { flex: 1 }]}>Progress</Text>
          <Text style={styles.meta}>›</Text>
        </Pressable>
        <Pressable style={[styles.card, styles.row]} onPress={() => router.push('/exercises')}>
          <Text style={[styles.name, { flex: 1 }]}>Exercises</Text>
          <Text style={styles.meta}>{exercises.size} ›</Text>
        </Pressable>
      </ScrollView>
    </Screen>
  );
}

const makeStyles = (colors: Palette) =>
  StyleSheet.create({
    content: { paddingHorizontal: space.l, paddingBottom: space.l, gap: space.s },
    empty: { color: colors.muted, textAlign: 'center', marginVertical: space.xl },
    card: { backgroundColor: colors.card, borderRadius: 10, padding: space.l },
    row: { flexDirection: 'row', alignItems: 'center' },
    next: { backgroundColor: colors.accent, marginBottom: space.m },
    nextLabel: { color: colors.onAccentMuted, fontSize: 12, fontWeight: '700', letterSpacing: 1 },
    nextName: { color: colors.onAccent, fontSize: 26, fontWeight: '700', marginTop: space.xs },
    nextMeta: { color: colors.onAccent, marginTop: space.xs, lineHeight: 20 },
    section: { color: colors.muted, fontSize: 13, fontWeight: '600', marginTop: space.s },
    name: { fontSize: 17, fontWeight: '600', color: colors.text },
    badge: { fontSize: 13, color: colors.accent, fontWeight: '600' },
    meta: { color: colors.muted, marginTop: 2 },
    raised: { color: colors.success, marginTop: 2 },
    startButton: {
      backgroundColor: colors.card,
      borderRadius: 8,
      paddingVertical: space.m,
      alignItems: 'center',
      marginTop: space.m,
    },
    activeButtons: { flexDirection: 'row', gap: space.s },
    discardButton: {
      borderRadius: 8,
      paddingVertical: space.m,
      alignItems: 'center',
      marginTop: space.m,
      borderWidth: 1.5,
      borderColor: colors.onAccent,
    },
    discardText: { color: colors.onAccent, fontSize: 17, fontWeight: '600' },
    startText: { color: colors.accent, fontSize: 17, fontWeight: '700' },
  });
