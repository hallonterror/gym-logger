import { StyleSheet, Text, View } from 'react-native';

import { loadBar, platesFor } from '@/domain/plates';
import { formatWeight, Unit } from '@/domain/units';
import { Grams } from '@/domain/weight';
import { Palette, space, useThemed } from './theme';

const MAX_PLATE_HEIGHT = 56;

/** Plate thickness on screen, by weight relative to the heaviest plate. */
function thickness(weight: Grams, heaviest: Grams): number {
  return 7 + Math.round((weight / heaviest) * 13);
}

/**
 * One side of the bar, loaded with the fewest plates for `total`: the sleeve,
 * then plates from the collar outwards, heaviest first.
 */
export function PlateBar({ total, bar, unit }: { total: Grams; bar: Grams; unit: Unit }) {
  const { colors, styles } = useThemed(makeStyles);
  const inventory = platesFor(unit);
  const load = loadBar(total, bar, inventory);
  const heaviest = Math.max(...inventory.map((p) => p.weight));
  const exact = Math.abs(load.remainder) < 5;
  const names = load.perSide.map((p) => formatWeight(p.weight, unit, false));

  return (
    <View style={styles.wrap} accessibilityLabel={`Per side: ${names.join(', ') || 'no plates'}`}>
      <View style={styles.drawing}>
        <View style={styles.shaft} />
        <View style={styles.collar} />
        {load.perSide.map((p, i) => (
          <View
            key={i}
            style={[
              styles.plate,
              {
                height: Math.round(MAX_PLATE_HEIGHT * p.size),
                width: thickness(p.weight, heaviest),
                backgroundColor: p.color,
              },
            ]}
          />
        ))}
        <View style={styles.sleeveEnd} />
      </View>
      <Text style={styles.text}>
        {load.perSide.length ? `Per side: ${names.join(' + ')}` : 'Empty bar'}
        <Text style={styles.muted}> · bar {formatWeight(bar, unit)}</Text>
      </Text>
      {!exact ? (
        <Text style={styles.warning}>
          Closest with your plates: {formatWeight(load.loaded, unit)}
        </Text>
      ) : null}
    </View>
  );
}

const makeStyles = (colors: Palette) =>
  StyleSheet.create({
    wrap: { marginBottom: space.m },
    drawing: { flexDirection: 'row', alignItems: 'center', height: MAX_PLATE_HEIGHT + 4 },
    shaft: { width: 28, height: 6, backgroundColor: colors.metal, borderRadius: 2 },
    collar: {
      width: 6,
      height: 18,
      backgroundColor: colors.metalDark,
      borderRadius: 1,
      marginRight: 2,
    },
    plate: {
      borderRadius: 3,
      marginRight: 2,
      borderWidth: StyleSheet.hairlineWidth,
      borderColor: 'rgba(0,0,0,0.35)',
    },
    sleeveEnd: { width: 24, height: 10, backgroundColor: colors.metalLight, borderRadius: 2 },
    text: { color: colors.text, marginTop: space.xs, fontVariant: ['tabular-nums'] },
    muted: { color: colors.muted },
    warning: { color: colors.danger, marginTop: 2 },
  });
