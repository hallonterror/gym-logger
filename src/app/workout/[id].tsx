import { router, useLocalSearchParams } from 'expo-router';
import { useMemo, useState } from 'react';
import { Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';

import { newWorkout, workoutEntry } from '@/domain/defaults';
import { live } from '@/domain/sync';
import { Id } from '@/domain/types';
import { formatWeight } from '@/domain/units';
import { rotation } from '@/store/reducer';
import { useStore } from '@/store/StoreProvider';
import { Button, Field, KEYBOARD_DONE_ID, KeyboardDoneBar } from '@/ui/components';
import { IconButton } from '@/ui/IconButton';
import { confirm } from '@/ui/confirm';
import { Screen } from '@/ui/Screen';
import { Palette, space, useThemed } from '@/ui/theme';

interface Entry {
  exerciseId: Id;
  sets: string;
  reps: string;
}

const parseCount = (text: string) => {
  const n = Number(text.trim());
  return Number.isInteger(n) && n > 0 ? n : undefined;
};

function CountInput({
  value,
  onChange,
  label,
}: {
  value: string;
  onChange: (v: string) => void;
  label: string;
}) {
  const { colors, styles } = useThemed(makeStyles);
  return (
    <TextInput
      accessibilityLabel={label}
      value={value}
      onChangeText={onChange}
      keyboardType="number-pad"
      selectTextOnFocus
      inputAccessoryViewID={Platform.OS === 'ios' ? KEYBOARD_DONE_ID : undefined}
      style={[styles.count, parseCount(value) === undefined && { borderColor: colors.danger }]}
    />
  );
}

export default function EditWorkout() {
  const { colors, styles } = useThemed(makeStyles);
  const { id } = useLocalSearchParams<{ id: string }>();
  const { state, dispatch } = useStore();
  const { unit } = state.settings;
  const isNew = id === 'new';
  const original = useMemo(
    () => state.workouts.find((w) => w.id === id) ?? newWorkout(rotation(state).length),
    // Only on mount: the form owns the values while it is open.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  );

  const [name, setName] = useState(original.name);
  const [entries, setEntries] = useState<Entry[]>(
    original.exercises.map((x) => ({
      exerciseId: x.exerciseId,
      sets: String(x.sets),
      reps: String(x.reps),
    })),
  );

  const exercises = live(state.exercises).sort((a, b) => a.name.localeCompare(b.name));
  const byId = new Map(exercises.map((e) => [e.id, e]));
  const shown = entries.filter((e) => byId.has(e.exerciseId));
  const available = exercises.filter((e) => !entries.some((x) => x.exerciseId === e.id));

  const valid =
    name.trim() !== '' &&
    shown.every((e) => parseCount(e.sets) !== undefined && parseCount(e.reps) !== undefined);

  const update = (index: number, change: Partial<Entry>) =>
    setEntries((list) => list.map((e, i) => (i === index ? { ...e, ...change } : e)));
  const move = (index: number, by: -1 | 1) =>
    setEntries((list) => {
      const next = list.slice();
      [next[index], next[index + by]] = [next[index + by], next[index]];
      return next;
    });

  function save() {
    dispatch({
      type: 'saveWorkout',
      workout: {
        ...original,
        name: name.trim(),
        exercises: shown.map((e) => ({
          exerciseId: e.exerciseId,
          sets: parseCount(e.sets)!,
          reps: parseCount(e.reps)!,
        })),
      },
    });
    router.back();
  }

  async function remove() {
    const ok = await confirm(
      `Delete ${original.name}?`,
      'Logged sessions of this workout are kept.',
      'Delete',
      true,
    );
    if (!ok) return;
    dispatch({ type: 'deleteWorkout', id: original.id });
    router.back();
  }

  return (
    <Screen
      title={isNew ? 'New workout' : original.name}
      back
      action={{ label: 'Save', onPress: save, disabled: !valid }}
    >
      <ScrollView
        contentContainerStyle={{ paddingHorizontal: space.l, paddingBottom: space.xl }}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        automaticallyAdjustKeyboardInsets
      >
        <Field
          label="Name"
          value={name}
          onChangeText={setName}
          placeholder="e.g. A, Push day, Monday"
          autoFocus={isNew}
        />

        <Text style={styles.section}>Exercises · sets × reps</Text>
        {shown.length === 0 ? (
          <Text style={styles.muted}>Tap exercises below to add them.</Text>
        ) : null}
        {shown.map((entry, i) => {
          const exercise = byId.get(entry.exerciseId)!;
          const index = entries.indexOf(entry);
          return (
            <View key={entry.exerciseId} style={styles.entry}>
              <View style={{ flex: 1 }}>
                <Text style={styles.name} numberOfLines={1}>
                  {exercise.name}
                </Text>
                <Text style={styles.muted}>{formatWeight(exercise.weight, unit)}</Text>
              </View>
              <CountInput
                label={`${exercise.name} sets`}
                value={entry.sets}
                onChange={(sets) => update(index, { sets })}
              />
              <Text style={styles.times}>×</Text>
              <CountInput
                label={`${exercise.name} reps`}
                value={entry.reps}
                onChange={(reps) => update(index, { reps })}
              />
              <IconButton
                glyph="▲"
                label={`Move ${exercise.name} up`}
                disabled={i === 0}
                onPress={() => move(index, -1)}
              />
              <IconButton
                glyph="▼"
                label={`Move ${exercise.name} down`}
                disabled={i === shown.length - 1}
                onPress={() => move(index, 1)}
              />
              <IconButton
                glyph="✕"
                label={`Remove ${exercise.name}`}
                color={colors.danger}
                onPress={() => setEntries((list) => list.filter((e) => e !== entry))}
              />
            </View>
          );
        })}

        <Text style={[styles.section, { marginTop: space.xl }]}>Add exercise</Text>
        <View style={styles.chips}>
          {available.map((e) => (
            <Pressable
              key={e.id}
              accessibilityRole="button"
              style={({ pressed }) => [styles.chip, pressed && { opacity: 0.6 }]}
              onPress={() =>
                setEntries((list) => {
                  const x = workoutEntry(e);
                  return [
                    ...list,
                    { exerciseId: x.exerciseId, sets: String(x.sets), reps: String(x.reps) },
                  ];
                })
              }
            >
              <Text style={styles.chipText}>+ {e.name}</Text>
            </Pressable>
          ))}
          <Pressable
            style={[styles.chip, styles.chipNew]}
            onPress={() => router.push('/exercise/new')}
          >
            <Text style={styles.chipText}>New exercise…</Text>
          </Pressable>
        </View>

        <View style={{ marginTop: space.xl }}>
          <Button title="Save" onPress={save} disabled={!valid} />
          {!isNew ? <Button title="Delete workout" kind="plainDanger" onPress={remove} /> : null}
        </View>
      </ScrollView>
      <KeyboardDoneBar />
    </Screen>
  );
}

const makeStyles = (colors: Palette) =>
  StyleSheet.create({
    section: { color: colors.muted, fontSize: 13, fontWeight: '600', marginBottom: space.s },
    muted: { color: colors.muted },
    entry: {
      flexDirection: 'row',
      alignItems: 'center',
      backgroundColor: colors.card,
      borderRadius: 10,
      paddingVertical: space.s,
      paddingLeft: space.m,
      paddingRight: space.xs,
      marginBottom: space.s,
      gap: space.xs,
    },
    name: { fontSize: 16, fontWeight: '600', color: colors.text },
    count: {
      width: 44,
      paddingVertical: space.s,
      textAlign: 'center',
      fontSize: 16,
      color: colors.text,
      borderWidth: StyleSheet.hairlineWidth,
      borderColor: colors.border,
      borderRadius: 6,
      backgroundColor: colors.bg,
    },
    times: { color: colors.muted },
    chips: { flexDirection: 'row', flexWrap: 'wrap', gap: space.s },
    chip: {
      backgroundColor: colors.card,
      borderRadius: 16,
      paddingHorizontal: space.m,
      paddingVertical: space.s,
      borderWidth: StyleSheet.hairlineWidth,
      borderColor: colors.border,
    },
    chipNew: { borderStyle: 'dashed', borderColor: colors.accent },
    chipText: { color: colors.accent, fontSize: 15 },
  });
