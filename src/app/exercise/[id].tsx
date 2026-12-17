import { router, useLocalSearchParams } from 'expo-router';
import { useMemo, useState } from 'react';
import { Alert, ScrollView, Text } from 'react-native';

import { newExercise } from '@/domain/defaults';
import { Equipment } from '@/domain/types';
import { formatWeight, parseWeight } from '@/domain/units';
import { useStore } from '@/store/StoreProvider';
import { Button, Field, KeyboardDoneBar, Row, Segmented } from '@/ui/components';
import { Screen } from '@/ui/Screen';
import { colors, space } from '@/ui/theme';

const EQUIPMENT: { value: Equipment; label: string }[] = [
  { value: 'barbell', label: 'Barbell' },
  { value: 'dumbbell', label: 'Dumbbell' },
  { value: 'machine', label: 'Machine' },
  { value: 'bodyweight', label: 'Body' },
];

const parseCount = (text: string) => {
  const n = Number(text.trim());
  return Number.isInteger(n) && n > 0 ? n : undefined;
};

export default function EditExercise() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { state, dispatch } = useStore();
  const { unit } = state.settings;
  const isNew = id === 'new';
  const original = useMemo(
    () => state.exercises.find((e) => e.id === id) ?? newExercise(unit),
    // Only on mount: the form owns the values while it is open.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  );

  const w = (g: number) => formatWeight(g, unit, false);
  const [name, setName] = useState(original.name);
  const [weight, setWeight] = useState(w(original.weight));
  const [increment, setIncrement] = useState(w(original.increment));
  const [barWeight, setBarWeight] = useState(w(original.barWeight));
  const [equipment, setEquipment] = useState<Equipment>(original.equipment);
  const [sets, setSets] = useState(String(original.defaultSets));
  const [reps, setReps] = useState(String(original.defaultReps));
  const [rest, setRest] = useState(String(original.restSeconds));
  const [note, setNote] = useState(original.note);

  const parsed = {
    weight: parseWeight(weight, unit),
    increment: parseWeight(increment, unit),
    barWeight: equipment === 'barbell' ? parseWeight(barWeight, unit) : original.barWeight,
    sets: parseCount(sets),
    reps: parseCount(reps),
    rest: rest.trim() === '' ? 0 : parseCount(rest),
  };
  const problems = [
    !name.trim() && 'a name',
    parsed.weight === undefined && 'a weight',
    parsed.increment === undefined && 'an increment',
    parsed.barWeight === undefined && 'a bar weight',
    parsed.sets === undefined && 'sets',
    parsed.reps === undefined && 'reps',
    parsed.rest === undefined && 'rest seconds',
  ].filter(Boolean);

  function save() {
    dispatch({
      type: 'saveExercise',
      exercise: {
        ...original,
        name: name.trim(),
        weight: parsed.weight!,
        increment: parsed.increment!,
        barWeight: parsed.barWeight!,
        equipment,
        defaultSets: parsed.sets!,
        defaultReps: parsed.reps!,
        restSeconds: parsed.rest!,
        note: note.trim(),
      },
    });
    router.back();
  }

  function remove() {
    Alert.alert(
      `Delete ${original.name}?`,
      'It is also removed from every workout. Logged sessions are kept.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: () => {
            dispatch({ type: 'deleteExercise', id: original.id });
            router.back();
          },
        },
      ],
    );
  }

  const weightLabel =
    equipment === 'dumbbell' ? `Weight per dumbbell (${unit})` : `Weight (${unit})`;

  return (
    <Screen
      title={isNew ? 'New exercise' : original.name}
      back
      action={{ label: 'Save', onPress: save, disabled: problems.length > 0 }}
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
          placeholder="e.g. Squat"
          autoFocus={isNew}
        />
        <Segmented
          label="Equipment"
          options={EQUIPMENT}
          value={equipment}
          onChange={setEquipment}
        />
        <Row>
          <Field
            label={weightLabel}
            value={weight}
            onChangeText={setWeight}
            keyboardType="decimal-pad"
          />
          <Field
            label={`Increment (${unit})`}
            value={increment}
            onChangeText={setIncrement}
            keyboardType="decimal-pad"
            hint="Added when all sets succeed"
          />
        </Row>
        {equipment === 'barbell' ? (
          <Field
            label={`Bar weight (${unit})`}
            value={barWeight}
            onChangeText={setBarWeight}
            keyboardType="decimal-pad"
          />
        ) : null}
        <Row>
          <Field label="Sets" value={sets} onChangeText={setSets} keyboardType="number-pad" />
          <Field label="Reps" value={reps} onChangeText={setReps} keyboardType="number-pad" />
          <Field label="Rest (s)" value={rest} onChangeText={setRest} keyboardType="number-pad" />
        </Row>
        <Field
          label="Note"
          value={note}
          onChangeText={setNote}
          placeholder="e.g. pin 7, seat 3, blue band"
        />
        {problems.length > 0 ? (
          <Text style={{ color: colors.danger, marginBottom: space.s }}>
            Needs {problems.join(', ')}.
          </Text>
        ) : null}
        <Button title="Save" onPress={save} disabled={problems.length > 0} />
        {!isNew ? <Button title="Delete exercise" kind="plain" onPress={remove} /> : null}
      </ScrollView>
      <KeyboardDoneBar />
    </Screen>
  );
}
