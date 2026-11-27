import { createContext, useContext } from 'react';
import type { ThemePreference } from '@/types/database';

export interface ThemeApi {
  theme: ThemePreference;
  resolved: 'light' | 'dark';
  setTheme: (theme: ThemePreference) => void;
}

export const ThemeContext = createContext<ThemeApi | null>(null);
export const THEME_STORAGE_KEY = 'learnhub.theme';

export function useTheme(): ThemeApi {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error('useTheme phải được dùng bên trong <ThemeProvider>.');
  return ctx;
}
