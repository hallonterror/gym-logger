import { Redirect, router } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { sessionVolume } from '@/domain/progression';
import { pendingSets, setEntryWeight, tapSetAndRest } from '@/domain/session';
import { SetResult } from '@/domain/types';
import { formatVolume, formatWeight, toGrams } from '@/domain/units';
import { RestBar } from '@/rest/RestBar';
import { useStore } from '@/store/StoreProvider';
import { Button } from '@/ui/components';
import { confirm } from '@/ui/confirm';
import { IconButton } from '@/ui/IconButton';
import { PlateBar } from '@/ui/PlateBar';
import { Screen } from '@/ui/Screen';
import { Palette, space, useThemed } from '@/ui/theme';

function SetButton({
  set,
  label,
  onPress,
}: {
  set: SetResult;
  label: string;
  onPress: () => void;
}) {
  const { colors, styles } = useThemed(makeStyles);
  const style =
    set.state === 'done'
      ? styles.setDone
      : set.state === 'failed'
        ? styles.setFailed
        : styles.setPending;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${label}: ${set.state === 'failed' ? `failed, ${set.repsDone ?? 0} reps` : set.state}`}
      onPress={onPress}
      style={({ pressed }) => [styles.set, style, pressed && { opacity: 0.6 }]}
    >
      <Text style={[styles.setText, set.state !== 'pending' && { color: colors.onStatus }]}>
        {set.state === 'failed' ? (set.repsDone ?? 0) : set.reps}
      </Text>
    </Pressable>
  );
}

export default function ActiveSession() {
  const { colors, styles } = useThemed(makeStyles);
  const { state, active, setActive, finishActive } = useStore();
  if (!active) return <Redirect href="/" />;

  const { unit } = state.settings;
  const workout = state.workouts.find((w) => w.id === active.workoutId);
  const exercises = new Map(state.exercises.map((e) => [e.id, e]));
  const pending = pendingSets(active);

  async function finish() {
    if (pending > 0) {
      const ok = await confirm(
        'Finish workout?',
        `${pending} set${pending === 1 ? ' is' : 's are'} not done. They count as not completed, so those exercises keep their weight.`,
        'Finish',
      );
      if (!ok) return;
    }
    finishActive();
    router.replace('/');
  }

  async function discard() {
    const ok = await confirm(
      'Discard workout?',
      'Nothing from this workout is logged and no weights change.',
      'Discard',
      true,
    );
    if (!ok) return;
    setActive(null);
    router.replace('/');
  }

  return (
    <Screen
      title={workout?.name ?? 'Workout'}
      back
      footer={
        <View>
          <RestBar />
          <Text style={styles.volume}>
            Lifted so far: {formatVolume(sessionVolume(active), unit)}
          </Text>
          <Button title="Finish workout" onPress={finish} />
        </View>
      }
    >
      <ScrollView contentContainerStyle={styles.content}>
        <Text style={styles.hint}>
          Tap a set when it’s done. If you missed reps, keep tapping: each tap takes off one rep.
        </Text>
        {active.entries.map((entry) => {
          const exercise = exercises.get(entry.exerciseId);
          const name = exercise?.name ?? 'Deleted exercise';
          const step = exercise?.increment || toGrams(unit === 'kg' ? 2.5 : 5, unit);
          const restSeconds =
            workout?.exercises.find((x) => x.exerciseId === entry.exerciseId)?.restSeconds ??
            exercise?.restSeconds ??
            0;
          return (
            <View key={entry.exerciseId} style={styles.card}>
              <View style={styles.header}>
                <Text style={styles.name} numberOfLines={1}>
                  {name}
                </Text>
                <IconButton
                  glyph="−"
                  label={`Lower ${name} weight`}
                  onPress={() =>
                    setActive(setEntryWeight(active, entry.exerciseId, entry.weight - step))
                  }
                />
                <Text style={styles.weight}>{formatWeight(entry.weight, unit)}</Text>
                <IconButton
                  glyph="+"
                  label={`Raise ${name} weight`}
                  onPress={() =>
                    setActive(setEntryWeight(active, entry.exerciseId, entry.weight + step))
                  }
                />
              </View>
              {exercise?.equipment === 'barbell' ? (
                <PlateBar total={entry.weight} bar={exercise.barWeight} unit={unit} />
              ) : null}
              <View style={styles.sets}>
                {entry.sets.map((set, i) => (
                  <SetButton
                    key={i}
                    set={set}
                    label={`${name} set ${i + 1}`}
                    onPress={() =>
                      setActive(tapSetAndRest(active, entry.exerciseId, i, restSeconds))
                    }
                  />
                ))}
              </View>
              {exercise?.note ? <Text style={styles.note}>{exercise.note}</Text> : null}
            </View>
          );
        })}
        <Button title="Discard workout" kind="plainDanger" onPress={discard} />
      </ScrollView>
    </Screen>
  );
}

const makeStyles = (colors: Palette) =>
  StyleSheet.create({
    content: { paddingHorizontal: space.l, paddingBottom: space.l, gap: space.m },
    hint: { color: colors.muted },
    card: { backgroundColor: colors.card, borderRadius: 10, padding: space.l },
    header: { flexDirection: 'row', alignItems: 'center', marginBottom: space.m },
    name: { flex: 1, fontSize: 18, fontWeight: '600', color: colors.text },
    weight: {
      fontSize: 18,
      fontWeight: '600',
      color: colors.text,
      minWidth: 72,
      textAlign: 'center',
    },
    sets: { flexDirection: 'row', flexWrap: 'wrap', gap: space.m },
    set: {
      width: 52,
      height: 52,
      borderRadius: 26,
      alignItems: 'center',
      justifyContent: 'center',
      borderWidth: 2,
    },
    setPending: { borderColor: colors.border, backgroundColor: colors.bg },
    setDone: { borderColor: colors.success, backgroundColor: colors.success },
    setFailed: { borderColor: colors.danger, backgroundColor: colors.danger },
    setText: { fontSize: 18, fontWeight: '700', color: colors.text },
    note: { color: colors.muted, marginTop: space.m },
    volume: { color: colors.muted, textAlign: 'center', marginBottom: space.xs },
  });
