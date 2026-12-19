import { Pressable, StyleSheet, Text, View } from 'react-native';

import { extendRest, formatSeconds, restRemaining } from '@/domain/session';
import { useStore } from '@/store/StoreProvider';
import { Palette, space, useThemed } from '@/ui/theme';
import { useNow } from './useNow';

/** Countdown for the current rest, with +30 s and Skip. Renders nothing without a rest. */
export function RestBar() {
  const { colors, styles } = useThemed(makeStyles);
  const { active, setActive } = useStore();
  const rest = active?.rest;
  const now = useNow(!!rest);
  if (!active || !rest) return null;

  const left = restRemaining(rest, now);
  const done = left === 0;
  const progress = rest.seconds > 0 ? 1 - left / rest.seconds : 1;
  const clear = () => setActive({ ...active, rest: undefined });

  return (
    <View style={[styles.bar, done && styles.barDone]} accessibilityLiveRegion="polite">
      {!done ? (
        // The track covers the whole bar (padding included), so 100 % really is full width.
        <View style={styles.track} pointerEvents="none">
          <View style={[styles.fill, { width: `${Math.min(100, progress * 100)}%` }]} />
        </View>
      ) : null}
      <Text style={[styles.time, done && { color: colors.onStatus }]}>
        {done ? 'Go! Next set' : `Rest ${formatSeconds(left)}`}
      </Text>
      {!done ? (
        <Pressable
          accessibilityRole="button"
          hitSlop={8}
          onPress={() => setActive({ ...active, rest: extendRest(rest, 30) })}
        >
          <Text style={styles.action}>+30 s</Text>
        </Pressable>
      ) : null}
      <Pressable accessibilityRole="button" hitSlop={8} onPress={clear}>
        <Text style={[styles.action, done && { color: colors.onStatus }]}>
          {done ? 'OK' : 'Skip'}
        </Text>
      </Pressable>
    </View>
  );
}

const makeStyles = (colors: Palette) =>
  StyleSheet.create({
    bar: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: space.l,
      backgroundColor: colors.inverse,
      borderRadius: 10,
      paddingHorizontal: space.l,
      paddingVertical: space.m,
      marginBottom: space.s,
      overflow: 'hidden',
    },
    barDone: { backgroundColor: colors.success },
    track: { position: 'absolute', left: 0, right: 0, top: 0, bottom: 0 },
    fill: { height: '100%', backgroundColor: colors.onInverse, opacity: 0.15 },
    time: {
      flex: 1,
      color: colors.onInverse,
      fontSize: 20,
      fontWeight: '700',
      fontVariant: ['tabular-nums'],
    },
    action: { color: colors.onInverse, fontSize: 16, fontWeight: '600' },
  });
