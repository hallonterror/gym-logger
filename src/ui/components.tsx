import { ReactNode } from 'react';
import {
  InputAccessoryView,
  Keyboard,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  TextInputProps,
  View,
} from 'react-native';

import { Palette, space, useThemed } from './theme';

export const KEYBOARD_DONE_ID = 'keyboard-done';

/**
 * iOS number pads have no return key. Render this once per screen that has
 * Fields: it puts a "Done" bar above the keyboard that closes it.
 */
export function KeyboardDoneBar() {
  const { colors, styles } = useThemed(makeStyles);
  if (Platform.OS !== 'ios') return null;
  return (
    <InputAccessoryView nativeID={KEYBOARD_DONE_ID}>
      <View style={styles.doneBar}>
        <Pressable accessibilityRole="button" hitSlop={12} onPress={() => Keyboard.dismiss()}>
          <Text style={styles.doneText}>Done</Text>
        </Pressable>
      </View>
    </InputAccessoryView>
  );
}

export function Field({
  label,
  hint,
  ...input
}: TextInputProps & { label: string; hint?: string }) {
  const { colors, styles } = useThemed(makeStyles);
  return (
    <View style={styles.field}>
      <Text style={styles.label}>{label}</Text>
      <TextInput
        style={styles.input}
        placeholderTextColor={colors.muted}
        returnKeyType="done"
        inputAccessoryViewID={Platform.OS === 'ios' ? KEYBOARD_DONE_ID : undefined}
        {...input}
      />
      {hint ? <Text style={styles.hint}>{hint}</Text> : null}
    </View>
  );
}

export function Button({
  title,
  onPress,
  kind = 'primary',
  disabled,
}: {
  title: string;
  onPress: () => void;
  kind?: 'primary' | 'danger' | 'plain' | 'plainDanger';
  disabled?: boolean;
}) {
  const { colors, styles } = useThemed(makeStyles);
  const bg = kind === 'primary' ? colors.accent : kind === 'danger' ? colors.danger : 'transparent';
  const fg =
    kind === 'plain'
      ? colors.accent
      : kind === 'plainDanger'
        ? colors.danger
        : kind === 'danger'
          ? colors.onStatus
          : colors.onAccent;
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      disabled={disabled}
      style={({ pressed }) => [
        styles.button,
        { backgroundColor: bg, opacity: disabled ? 0.4 : pressed ? 0.7 : 1 },
      ]}
    >
      <Text style={[styles.buttonText, { color: fg }]}>{title}</Text>
    </Pressable>
  );
}

export function Segmented<T extends string>({
  label,
  options,
  value,
  onChange,
}: {
  label?: string;
  options: { value: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
}) {
  const { colors, styles } = useThemed(makeStyles);
  return (
    <View style={styles.field}>
      {label ? <Text style={styles.label}>{label}</Text> : null}
      <View style={styles.segmented}>
        {options.map((o) => {
          const selected = o.value === value;
          return (
            <Pressable
              key={o.value}
              accessibilityRole="button"
              accessibilityState={{ selected }}
              onPress={() => onChange(o.value)}
              style={[styles.segment, selected && { backgroundColor: colors.accent }]}
            >
              <Text style={{ color: selected ? colors.onAccent : colors.text }}>{o.label}</Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

export function Row({ children }: { children: ReactNode }) {
  return <View style={{ flexDirection: 'row', gap: space.m }}>{children}</View>;
}

const makeStyles = (colors: Palette) =>
  StyleSheet.create({
    field: { flex: 1, marginBottom: space.l },
    label: { color: colors.muted, fontSize: 13, marginBottom: space.xs },
    hint: { color: colors.muted, fontSize: 12, marginTop: space.xs },
    input: {
      backgroundColor: colors.card,
      borderColor: colors.border,
      borderWidth: StyleSheet.hairlineWidth,
      borderRadius: 8,
      paddingHorizontal: space.m,
      paddingVertical: space.s + 2,
      fontSize: 17,
      color: colors.text,
    },
    button: { borderRadius: 8, paddingVertical: space.m, alignItems: 'center', marginTop: space.s },
    buttonText: { fontSize: 17, fontWeight: '600' },
    segmented: {
      flexDirection: 'row',
      borderRadius: 8,
      borderWidth: StyleSheet.hairlineWidth,
      borderColor: colors.border,
      overflow: 'hidden',
      backgroundColor: colors.card,
    },
    doneBar: {
      flexDirection: 'row',
      justifyContent: 'flex-end',
      paddingHorizontal: space.l,
      paddingVertical: space.s,
      backgroundColor: colors.toolbar,
      borderTopWidth: StyleSheet.hairlineWidth,
      borderTopColor: colors.border,
    },
    doneText: { color: colors.accent, fontSize: 17, fontWeight: '600' },
    segment: { flex: 1, paddingVertical: space.s + 2, alignItems: 'center' },
  });
