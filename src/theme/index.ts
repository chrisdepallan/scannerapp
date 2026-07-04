import { useColorScheme } from 'react-native';

/**
 * System-font, high-whitespace theme. Light + dark only, no brand chrome — the plan
 * calls for a calm, reliable feel with no onboarding carousel.
 */
export interface Theme {
  dark: boolean;
  bg: string;
  surface: string;
  card: string;
  text: string;
  textMuted: string;
  border: string;
  accent: string;
  accentText: string;
  danger: string;
}

const light: Theme = {
  dark: false,
  bg: '#ffffff',
  surface: '#f5f5f7',
  card: '#ffffff',
  text: '#11181c',
  textMuted: '#687076',
  border: '#e6e8eb',
  accent: '#0a7ea4',
  accentText: '#ffffff',
  danger: '#c0392b',
};

const dark: Theme = {
  dark: true,
  bg: '#0b0d0e',
  surface: '#151718',
  card: '#1c1f21',
  text: '#ecedee',
  textMuted: '#9ba1a6',
  border: '#2a2e30',
  accent: '#4bb6d8',
  accentText: '#04252f',
  danger: '#e74c3c',
};

export const spacing = { xs: 4, sm: 8, md: 16, lg: 24, xl: 32 } as const;
export const radius = { sm: 8, md: 12, lg: 20 } as const;

export function useTheme(): Theme {
  return useColorScheme() === 'dark' ? dark : light;
}
