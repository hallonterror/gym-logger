import { createContext, useContext, useMemo } from 'react';

import type { ThemeSetting } from '@/domain/storage';

export interface Palette {
  /** 'dark' content (status bar icons) on light themes and vice versa. */
  scheme: 'light' | 'dark';
  bg: string;
  card: string;
  text: string;
  muted: string;
  border: string;
  accent: string;
  /** Text and icons on top of `accent`. */
  onAccent: string;
  /** Secondary text on top of `accent`. */
  onAccentMuted: string;
  danger: string;
  success: string;
  /** Text on top of `danger`/`success`. */
  onStatus: string;
  /** Emphasised dark (or light, in dark themes) surfaces: totals, rest timer. */
  inverse: string;
  onInverse: string;
  onInverseMuted: string;
  /** The bar in plate drawings. */
  metal: string;
  metalDark: string;
  metalLight: string;
  /** The keyboard's Done bar (iOS). */
  toolbar: string;
}

const light: Palette = {
  scheme: 'light',
  bg: '#f5f5f7',
  card: '#ffffff',
  text: '#1c1c1e',
  muted: '#6e6e73',
  border: '#d1d1d6',
  accent: '#1565c0',
  onAccent: '#ffffff',
  onAccentMuted: '#d6e4f7',
  danger: '#c62828',
  success: '#2e7d32',
  onStatus: '#ffffff',
  inverse: '#1c1c1e',
  onInverse: '#ffffff',
  onInverseMuted: '#bdbdbd',
  metal: '#9e9e9e',
  metalDark: '#757575',
  metalLight: '#bdbdbd',
  toolbar: '#f1f1f3',
};

/** Warm paper tones with a deep teal accent. */
const sand: Palette = {
  scheme: 'light',
  bg: '#f4efe6',
  card: '#fffcf6',
  text: '#2b2620',
  muted: '#7a7064',
  border: '#ddd3c4',
  accent: '#0f6b66',
  onAccent: '#ffffff',
  onAccentMuted: '#cfe7e4',
  danger: '#b3402e',
  success: '#4f7a28',
  onStatus: '#ffffff',
  inverse: '#2b2620',
  onInverse: '#fffcf6',
  onInverseMuted: '#c9bfb1',
  metal: '#a39a8e',
  metalDark: '#7d7468',
  metalLight: '#c8bfb2',
  toolbar: '#ece5d8',
};

/** Soft dark grey. */
const dark: Palette = {
  scheme: 'dark',
  bg: '#16181c',
  card: '#22252b',
  text: '#eceef2',
  muted: '#9aa0aa',
  border: '#3a3e46',
  accent: '#5b9cf5',
  onAccent: '#0b1726',
  onAccentMuted: '#123055',
  danger: '#ef6461',
  success: '#5cc46f',
  onStatus: '#0e1012',
  inverse: '#eceef2',
  onInverse: '#16181c',
  onInverseMuted: '#5a606a',
  metal: '#7a808a',
  metalDark: '#5d636d',
  metalLight: '#9aa0aa',
  toolbar: '#2a2d33',
};

/** True black for OLED screens, with a bright orange accent. */
const black: Palette = {
  scheme: 'dark',
  bg: '#000000',
  card: '#111111',
  text: '#f2f2f2',
  muted: '#8c8c8c',
  border: '#2a2a2a',
  accent: '#ff9f1c',
  onAccent: '#1a0f00',
  onAccentMuted: '#5c3a00',
  danger: '#ff5c5c',
  success: '#3ddc84',
  onStatus: '#000000',
  inverse: '#f2f2f2',
  onInverse: '#000000',
  onInverseMuted: '#5c5c5c',
  metal: '#6e6e6e',
  metalDark: '#505050',
  metalLight: '#8c8c8c',
  toolbar: '#1a1a1a',
};

/** After the Monokai editor theme (github.com/kevinsawicki/monokai). */
const monokai: Palette = {
  scheme: 'dark',
  bg: '#272822',
  card: '#3e3d32',
  text: '#f8f8f2',
  muted: '#a59f85',
  border: '#49483e',
  accent: '#66d9ef',
  onAccent: '#272822',
  onAccentMuted: '#1d5f6b',
  danger: '#f92672',
  success: '#a6e22e',
  onStatus: '#272822',
  inverse: '#f8f8f2',
  onInverse: '#272822',
  onInverseMuted: '#75715e',
  metal: '#90908a',
  metalDark: '#75715e',
  metalLight: '#a59f85',
  toolbar: '#3e3d32',
};

export type ThemeName = 'light' | 'sand' | 'dark' | 'black' | 'monokai';
/** The setting: a theme, or follow the phone's light/dark mode. */
export type { ThemeSetting };

export const THEMES: Record<ThemeName, Palette> = { light, sand, dark, black, monokai };

export const THEME_OPTIONS: { value: ThemeSetting; label: string }[] = [
  { value: 'system', label: 'System' },
  { value: 'light', label: 'Light' },
  { value: 'sand', label: 'Sand' },
  { value: 'dark', label: 'Dark' },
  { value: 'black', label: 'Black' },
  { value: 'monokai', label: 'Monokai' },
];

export function resolveTheme(setting: ThemeSetting, systemDark: boolean): Palette {
  if (setting === 'system') return systemDark ? dark : light;
  return THEMES[setting] ?? light;
}

export const ThemeContext = createContext<Palette>(light);

export function useTheme(): Palette {
  return useContext(ThemeContext);
}

/** The palette plus styles built from it, rebuilt only when the theme changes. */
export function useThemed<T>(makeStyles: (colors: Palette) => T): { colors: Palette; styles: T } {
  const colors = useTheme();
  const styles = useMemo(() => makeStyles(colors), [colors, makeStyles]);
  return { colors, styles };
}

export const space = { xs: 4, s: 8, m: 12, l: 16, xl: 24 };
