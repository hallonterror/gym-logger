import { router, useLocalSearchParams } from 'expo-router';
import { useMemo, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';

import { newExercise } from '@/domain/defaults';
import { exerciseHistory } from '@/domain/log';
import { inRange, Range, RANGES } from '@/domain/progress';
import { Equipment } from '@/domain/types';
import { formatVolume, formatWeight, parseWeight } from '@/domain/units';
import { useStore } from '@/store/StoreProvider';
import { Button, Field, KeyboardDoneBar, Row, Segmented } from '@/ui/components';
import { confirm } from '@/ui/confirm';
import { Screen } from '@/ui/Screen';
import { WeightChart } from '@/ui/WeightChart';
import { Palette, space, useThemed } from '@/ui/theme';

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

function History({ exerciseId, initialRange }: { exerciseId: string; initialRange: Range }) {
  const { colors, styles } = useThemed(makeStyles);
  const { state, sessions } = useStore();
  const { unit } = state.settings;
  const [range, setRange] = useState<Range>(initialRange);
  const now = new Date();
  const history = exerciseHistory(sessions, exerciseId).filter((h) => inRange(h.at, range, now));
  const recent = history.slice(-5).reverse();
  return (
    <View style={styles.history}>
      <Text style={styles.historyTitle}>Progress</Text>
      <Segmented options={RANGES} value={range} onChange={setRange} />
      <WeightChart points={history} unit={unit} />
      {recent.map((h) => (
        <View key={h.sessionId} style={styles.historyRow}>
          <Text style={styles.historyDate}>
            {new Date(h.at).toLocaleDateString(undefined, { day: 'numeric', month: 'short' })}
          </Text>
          <Text style={styles.historyWeight}>{formatWeight(h.weight, unit)}</Text>
          <Text
            style={[
              styles.historySets,
              { color: h.outcome === 'success' ? colors.success : colors.danger },
            ]}
          >
            {h.sets}
          </Text>
          <Text style={styles.historyVolume}>{formatVolume(h.volume, unit)}</Text>
        </View>
      ))}
    </View>
  );
}

export default function EditExercise() {
  const { colors, styles } = useThemed(makeStyles);
  const { id, range } = useLocalSearchParams<{ id: string; range?: Range }>();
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

  async function remove() {
    const ok = await confirm(
      `Delete ${original.name}?`,
      'It is also removed from every workout. Logged sessions are kept.',
      'Delete',
      true,
    );
    if (!ok) return;
    dispatch({ type: 'deleteExercise', id: original.id });
    router.back();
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
        {!isNew ? <History exerciseId={original.id} initialRange={range ?? 'all'} /> : null}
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
        {!isNew ? <Button title="Delete exercise" kind="plainDanger" onPress={remove} /> : null}
      </ScrollView>
      <KeyboardDoneBar />
    </Screen>
  );
}

const makeStyles = (colors: Palette) =>
  StyleSheet.create({
    history: {
      backgroundColor: colors.card,
      borderRadius: 10,
      padding: space.l,
      marginBottom: space.xl,
    },
    historyTitle: { fontSize: 17, fontWeight: '600', color: colors.text, marginBottom: space.s },
    historyRow: { flexDirection: 'row', alignItems: 'center', gap: space.s, marginTop: space.xs },
    historyDate: { width: 56, color: colors.muted },
    historyWeight: { width: 70, color: colors.text, fontVariant: ['tabular-nums'] },
    historySets: { flex: 1, fontVariant: ['tabular-nums'] },
    historyVolume: { color: colors.muted, fontVariant: ['tabular-nums'] },
  });
