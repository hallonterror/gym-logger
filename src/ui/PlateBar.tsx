import { StyleSheet, Text, View } from 'react-native';

import { loadBar, PlateLoad, platesFor } from '@/domain/plates';
import { formatWeight, toGrams, Unit } from '@/domain/units';
import { Grams } from '@/domain/weight';
import { Palette, useThemed } from './theme';

/** Plate thickness on screen, by weight relative to the heaviest plate. */
function thickness(weight: Grams, heaviest: Grams, height: number): number {
  return Math.round((height / 56) * (7 + (weight / heaviest) * 13));
}

/** The fewest plates per side for `total` with the plates for `unit`. */
export function useLoad(total: Grams, bar: Grams, unit: Unit): PlateLoad {
  return loadBar(total, bar, platesFor(unit));
}

/**
 * One side of the bar: collar, plates from the collar outwards (heaviest
 * first) and the end of the sleeve. `height` is the height of a full-size plate.
 */
export function PlateDrawing({
  total,
  bar,
  unit,
  height = 40,
}: {
  total: Grams;
  bar: Grams;
  unit: Unit;
  height?: number;
}) {
  const { styles } = useThemed(makeStyles);
  const load = useLoad(total, bar, unit);
  const heaviest = Math.max(...platesFor(unit).map((p) => p.weight));
  return (
    <View
      style={[styles.drawing, { height: height + 2 }]}
      importantForAccessibility="no-hide-descendants"
    >
      <View style={[styles.shaft, { height: height * 0.11 }]} />
      <View style={[styles.collar, { height: height * 0.32 }]} />
      {load.perSide.map((p, i) => (
        <View
          key={i}
          style={[
            styles.plate,
            {
              height: Math.round(height * p.size),
              width: thickness(p.weight, heaviest, height),
              backgroundColor: p.color,
            },
          ]}
        />
      ))}
      <View style={[styles.sleeveEnd, { height: height * 0.18 }]} />
    </View>
  );
}

/** "Per side: 25 + 2.5 · bar 20 kg", and a warning when the weight can't be made exactly. */
export function PlateText({
  total,
  bar,
  unit,
  small = false,
  note,
}: {
  total: Grams;
  bar: Grams;
  unit: Unit;
  /** Smaller type, for use under an exercise name. */
  small?: boolean;
  /** Shown after the plates on the same line (small form only). */
  note?: string;
}) {
  const { styles } = useThemed(makeStyles);
  const load = useLoad(total, bar, unit);
  const names = load.perSide.map((p) => formatWeight(p.weight, unit, false));
  const exact = Math.abs(load.remainder) < 5;
  if (small) {
    // Short form under an exercise name: the bar is only mentioned when it isn't the usual one.
    const standardBar = Math.abs(bar - toGrams(unit === 'lb' ? 45 : 20, unit)) < 5;
    return (
      <>
        <Text style={[styles.text, styles.small]}>
          {load.perSide.length ? `${names.join(' + ')} per side` : 'Empty bar'}
          {!standardBar ? <Text style={styles.muted}> · bar {formatWeight(bar, unit)}</Text> : null}
          {note ? <Text style={styles.muted}> · {note}</Text> : null}
        </Text>
        {!exact ? (
          <Text style={[styles.warning, styles.small]}>
            Closest: {formatWeight(load.loaded, unit)}
          </Text>
        ) : null}
      </>
    );
  }
  return (
    <>
      <Text style={styles.text}>
        {load.perSide.length ? `Per side: ${names.join(' + ')}` : 'Empty bar'}
        <Text style={styles.muted}> · bar {formatWeight(bar, unit)}</Text>
      </Text>
      {!exact ? (
        <Text style={styles.warning}>
          Closest with your plates: {formatWeight(load.loaded, unit)}
        </Text>
      ) : null}
    </>
  );
}

const makeStyles = (colors: Palette) =>
  StyleSheet.create({
    drawing: { flexDirection: 'row', alignItems: 'center' },
    shaft: { width: 10, backgroundColor: colors.metal, borderRadius: 2 },
    collar: { width: 4, backgroundColor: colors.metalDark, borderRadius: 1, marginRight: 2 },
    plate: {
      borderRadius: 3,
      marginRight: 1.5,
      borderWidth: StyleSheet.hairlineWidth,
      borderColor: 'rgba(0,0,0,0.35)',
    },
    sleeveEnd: { width: 12, backgroundColor: colors.metalLight, borderRadius: 2 },
    text: { color: colors.text, fontVariant: ['tabular-nums'] },
    muted: { color: colors.muted },
    small: { fontSize: 13, marginTop: 1 },
    warning: { color: colors.danger, marginTop: 2 },
  });
