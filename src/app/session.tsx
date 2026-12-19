import { Redirect, router } from 'expo-router';
import { ReactNode, useState } from 'react';
import { Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';

import { sessionVolume } from '@/domain/progression';
import { pendingSets, setEntryWeight, tapSetAndRest } from '@/domain/session';
import { SetResult } from '@/domain/types';
import { formatVolume, formatWeight, parseWeight, toGrams, Unit } from '@/domain/units';
import { Grams } from '@/domain/weight';
import { RestBar } from '@/rest/RestBar';
import { useStore } from '@/store/StoreProvider';
import { Button, KEYBOARD_DONE_ID, KeyboardDoneBar } from '@/ui/components';
import { confirm } from '@/ui/confirm';
import { IconButton } from '@/ui/IconButton';
import { PlateDrawing, PlateText } from '@/ui/PlateBar';
import { Screen } from '@/ui/Screen';
import { Palette, space, useThemed } from '@/ui/theme';

/**
 * The row of set buttons. Buttons are sized so that five fill the row; fewer
 * keep that size, and more than five shrink to share the row.
 */
const SETS_PER_ROW = 5;
const SET_GAP = 8;

function SetRow({ count, children }: { count: number; children: (size: number) => ReactNode }) {
  const { styles } = useThemed(makeStyles);
  const [width, setWidth] = useState(0);
  const slots = Math.max(count, SETS_PER_ROW);
  const size = width > 0 ? Math.floor((width - (slots - 1) * SET_GAP) / slots) : 0;
  return (
    <View style={styles.sets} onLayout={(e) => setWidth(e.nativeEvent.layout.width)}>
      {size > 0 ? children(size) : null}
    </View>
  );
}

function SetButton({
  set,
  label,
  size,
  onPress,
}: {
  set: SetResult;
  label: string;
  size: number;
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
      style={({ pressed }) => [
        styles.set,
        { width: size, height: size, borderRadius: size / 2 },
        style,
        pressed && { opacity: 0.6 },
      ]}
    >
      <Text
        style={[
          styles.setText,
          { fontSize: Math.max(13, Math.min(20, size * 0.32)) },
          set.state !== 'pending' && { color: colors.onStatus },
        ]}
      >
        {set.state === 'failed' ? (set.repsDone ?? 0) : set.reps}
      </Text>
    </Pressable>
  );
}

/**
 * The day's weight for an exercise. Tap it to type any weight; Done or
 * tapping elsewhere applies it, and anything that isn't a weight is ignored.
 */
function WeightField({
  weight,
  unit,
  label,
  onChange,
}: {
  weight: Grams;
  unit: Unit;
  label: string;
  onChange: (weight: Grams) => void;
}) {
  const { styles } = useThemed(makeStyles);
  const [draft, setDraft] = useState<string | null>(null);

  function commit() {
    if (draft === null) return;
    const parsed = parseWeight(draft, unit);
    if (parsed !== undefined && parsed !== weight) onChange(parsed);
    setDraft(null);
  }

  if (draft === null) {
    return (
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${label}: ${formatWeight(weight, unit)}. Tap to type a weight`}
        hitSlop={6}
        onPress={() => setDraft(formatWeight(weight, unit, false))}
      >
        <Text style={[styles.weight, styles.weightTappable]}>{formatWeight(weight, unit)}</Text>
      </Pressable>
    );
  }
  return (
    <View style={styles.weightEdit}>
      <TextInput
        accessibilityLabel={label}
        value={draft}
        onChangeText={setDraft}
        onBlur={commit}
        onSubmitEditing={commit}
        keyboardType="decimal-pad"
        returnKeyType="done"
        autoFocus
        selectTextOnFocus
        inputAccessoryViewID={Platform.OS === 'ios' ? KEYBOARD_DONE_ID : undefined}
        style={styles.weightInput}
      />
      <Text style={styles.unit}>{unit}</Text>
    </View>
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
      <ScrollView
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        automaticallyAdjustKeyboardInsets
      >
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
                <View style={styles.titleColumn}>
                  <Text style={styles.name} numberOfLines={2}>
                    {name}
                  </Text>
                  {exercise?.equipment === 'barbell' ? (
                    <PlateText total={entry.weight} bar={exercise.barWeight} unit={unit} small />
                  ) : null}
                  {exercise?.note ? <Text style={styles.note}>{exercise.note}</Text> : null}
                </View>
                <IconButton
                  glyph="−"
                  label={`Lower ${name} weight`}
                  onPress={() =>
                    setActive(setEntryWeight(active, entry.exerciseId, entry.weight - step))
                  }
                />
                <WeightField
                  weight={entry.weight}
                  unit={unit}
                  label={`${name} weight`}
                  onChange={(weight) => setActive(setEntryWeight(active, entry.exerciseId, weight))}
                />
                <IconButton
                  glyph="+"
                  label={`Raise ${name} weight`}
                  onPress={() =>
                    setActive(setEntryWeight(active, entry.exerciseId, entry.weight + step))
                  }
                />
                {exercise?.equipment === 'barbell' ? (
                  <View style={styles.drawing}>
                    <PlateDrawing total={entry.weight} bar={exercise.barWeight} unit={unit} />
                  </View>
                ) : null}
              </View>
              <SetRow count={entry.sets.length}>
                {(size) =>
                  entry.sets.map((set, i) => (
                    <SetButton
                      key={i}
                      size={size}
                      set={set}
                      label={`${name} set ${i + 1}`}
                      onPress={() =>
                        setActive(tapSetAndRest(active, entry.exerciseId, i, restSeconds))
                      }
                    />
                  ))
                }
              </SetRow>
            </View>
          );
        })}
        <Button title="Discard workout" kind="plainDanger" onPress={discard} />
      </ScrollView>
      <KeyboardDoneBar />
    </Screen>
  );
}

const makeStyles = (colors: Palette) =>
  StyleSheet.create({
    content: { paddingHorizontal: space.l, paddingBottom: space.l, gap: space.m },
    hint: { color: colors.muted },
    card: { backgroundColor: colors.card, borderRadius: 10, padding: space.l },
    header: { flexDirection: 'row', alignItems: 'center', marginBottom: space.xs },
    titleColumn: { flex: 1, paddingRight: space.xs },
    name: { fontSize: 18, fontWeight: '600', color: colors.text },
    drawing: { marginLeft: space.s },
    weight: {
      fontSize: 18,
      fontWeight: '600',
      color: colors.text,
      textAlign: 'center',
    },
    /** Dotted underline hints that the weight can be tapped. */
    weightTappable: {
      textDecorationLine: 'underline',
      textDecorationStyle: 'dotted',
      textDecorationColor: colors.muted,
    },
    weightEdit: { flexDirection: 'row', alignItems: 'center', gap: 4 },
    weightInput: {
      width: 64,
      fontSize: 18,
      fontWeight: '600',
      color: colors.text,
      textAlign: 'right',
      paddingVertical: 2,
      paddingHorizontal: 6,
      borderWidth: 1.5,
      borderColor: colors.accent,
      borderRadius: 6,
      backgroundColor: colors.bg,
    },
    unit: { fontSize: 16, color: colors.muted },
    sets: { flexDirection: 'row', gap: SET_GAP, marginTop: space.m, minHeight: 40 },
    set: {
      alignItems: 'center',
      justifyContent: 'center',
      borderWidth: 2,
    },
    setPending: { borderColor: colors.border, backgroundColor: colors.bg },
    setDone: { borderColor: colors.success, backgroundColor: colors.success },
    setFailed: { borderColor: colors.danger, backgroundColor: colors.danger },
    setText: { fontSize: 18, fontWeight: '700', color: colors.text },
    note: { color: colors.muted, fontSize: 13, marginTop: 1 },
    volume: { color: colors.muted, textAlign: 'center', marginBottom: space.xs },
  });
