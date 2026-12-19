import { router } from 'expo-router';
import { ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Palette, space, useThemed } from './theme';

export interface HeaderAction {
  label: string;
  onPress: () => void;
  disabled?: boolean;
}

/**
 * A screen with our own header. We draw it ourselves instead of using the
 * native stack header so that safe-area insets and button layout are the
 * same on Android, iOS and the web preview.
 */
export function Screen({
  title,
  back = false,
  action,
  children,
  footer,
}: {
  title: string;
  back?: boolean;
  action?: HeaderAction;
  children: ReactNode;
  footer?: ReactNode;
}) {
  const { colors, styles } = useThemed(makeStyles);
  return (
    <SafeAreaView style={styles.root} edges={['top', 'bottom', 'left', 'right']}>
      <View style={styles.header}>
        {back ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Back"
            hitSlop={12}
            onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))}
            style={styles.back}
          >
            <Text style={styles.backText}>‹</Text>
          </Pressable>
        ) : null}
        <Text style={[styles.title, back && styles.titleSmall]} numberOfLines={1}>
          {title}
        </Text>
        {action ? (
          <Pressable
            accessibilityRole="button"
            accessibilityState={{ disabled: !!action.disabled }}
            disabled={action.disabled}
            hitSlop={12}
            onPress={action.onPress}
          >
            <Text style={[styles.action, action.disabled && { opacity: 0.35 }]}>
              {action.label}
            </Text>
          </Pressable>
        ) : null}
      </View>
      <View style={{ flex: 1 }}>{children}</View>
      {footer ? <View style={styles.footer}>{footer}</View> : null}
    </SafeAreaView>
  );
}

const makeStyles = (colors: Palette) =>
  StyleSheet.create({
    root: { flex: 1, backgroundColor: colors.bg },
    header: {
      flexDirection: 'row',
      alignItems: 'center',
      paddingHorizontal: space.l,
      paddingTop: space.m,
      paddingBottom: space.m,
      gap: space.m,
    },
    back: { marginLeft: -space.s, paddingHorizontal: space.s },
    backText: { fontSize: 34, lineHeight: 36, color: colors.accent },
    title: { flex: 1, fontSize: 30, fontWeight: '700', color: colors.text },
    titleSmall: { fontSize: 22 },
    action: { fontSize: 17, color: colors.accent, fontWeight: '500' },
    footer: { paddingHorizontal: space.l, paddingBottom: space.m },
  });
