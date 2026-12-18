import { Pressable, StyleSheet, Text, View } from 'react-native';

import { extendRest, formatSeconds, restRemaining } from '@/domain/session';
import { useStore } from '@/store/StoreProvider';
import { colors, space } from '@/ui/theme';
import { useNow } from './useNow';

/** Countdown for the current rest, with +30 s and Skip. Renders nothing without a rest. */
export function RestBar() {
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
      <View style={[styles.fill, { width: `${Math.min(100, progress * 100)}%` }]} />
      <Text style={styles.time}>{done ? 'Go! Next set' : `Rest ${formatSeconds(left)}`}</Text>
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
        <Text style={styles.action}>{done ? 'OK' : 'Skip'}</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.l,
    backgroundColor: colors.text,
    borderRadius: 10,
    paddingHorizontal: space.l,
    paddingVertical: space.m,
    marginBottom: space.s,
    overflow: 'hidden',
  },
  barDone: { backgroundColor: colors.success },
  fill: {
    position: 'absolute',
    left: 0,
    top: 0,
    bottom: 0,
    backgroundColor: 'rgba(255,255,255,0.15)',
  },
  time: { flex: 1, color: '#fff', fontSize: 20, fontWeight: '700', fontVariant: ['tabular-nums'] },
  action: { color: '#fff', fontSize: 16, fontWeight: '600' },
});
