import { useColorScheme } from 'react-native';

import { useStore } from '@/store/useStore';

export interface Palette {
  mode: 'light' | 'dark';
  bg: string;
  surface: string;
  surfaceAlt: string;
  text: string;
  textMuted: string;
  border: string;
  primary: string;
  onPrimary: string;
  primarySoft: string;
  accent: string;
  onAccent: string;
  accentSoft: string;
  danger: string;
  dangerSoft: string;
  success: string;
  successSoft: string;
  overlay: string;
}

const light: Palette = {
  mode: 'light',
  bg: '#FAF6EE',
  surface: '#FFFFFF',
  surfaceAlt: '#F2ECE0',
  text: '#1F2A24',
  textMuted: '#61705F',
  border: '#E6DECD',
  primary: '#1F5C45',
  onPrimary: '#FFFFFF',
  primarySoft: '#E3EDE6',
  accent: '#E0A100',
  onAccent: '#2B1F00',
  accentSoft: '#F8ECCB',
  danger: '#B3432F',
  dangerSoft: '#F7E2DD',
  success: '#1F6B4A',
  successSoft: '#E0EEE5',
  overlay: 'rgba(20, 26, 22, 0.45)',
};

const dark: Palette = {
  mode: 'dark',
  bg: '#121714',
  surface: '#1B221E',
  surfaceAlt: '#232B26',
  text: '#F1EDE3',
  textMuted: '#9FADA2',
  border: '#2F3A33',
  primary: '#7CC4A4',
  onPrimary: '#10201A',
  primarySoft: '#22312A',
  accent: '#F2BE3D',
  onAccent: '#231A00',
  accentSoft: '#332B14',
  danger: '#E5806B',
  dangerSoft: '#3A2320',
  success: '#8FD0AE',
  successSoft: '#1F3129',
  overlay: 'rgba(0, 0, 0, 0.6)',
};

export const palettes = { light, dark };

export const space = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  xxl: 32,
} as const;

export const radius = {
  control: 12,
  card: 16,
  pill: 999,
} as const;

export const fonts = {
  regular: 'PlusJakartaSans_400Regular',
  medium: 'PlusJakartaSans_500Medium',
  semibold: 'PlusJakartaSans_600SemiBold',
  bold: 'PlusJakartaSans_700Bold',
  extrabold: 'PlusJakartaSans_800ExtraBold',
} as const;

/** Resolves the active palette from the saved setting, in light or dark. */
export function useTheme(): Palette {
  const scheme = useColorScheme();
  const theme = useStore((state) => state.snapshot.settings.theme);
  const dark_ = theme === 'dark' || (theme === 'system' && scheme === 'dark');
  return dark_ ? dark : light;
}
