import { Pressable, StyleSheet, Text } from 'react-native';

import { colors } from './theme';

/** A small text-glyph button (▲ ▼ ✕), with a generous touch area. */
export function IconButton({
  glyph,
  label,
  onPress,
  disabled,
  color = colors.accent,
}: {
  glyph: string;
  label: string;
  onPress: () => void;
  disabled?: boolean;
  color?: string;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      disabled={disabled}
      hitSlop={8}
      onPress={onPress}
      style={({ pressed }) => [styles.button, { opacity: disabled ? 0.25 : pressed ? 0.5 : 1 }]}
    >
      <Text style={[styles.glyph, { color }]}>{glyph}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: { width: 36, height: 36, alignItems: 'center', justifyContent: 'center' },
  glyph: { fontSize: 18 },
});
