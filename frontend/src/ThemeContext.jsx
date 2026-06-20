import { createContext, useContext, useEffect, useState, useMemo, useCallback } from 'react';

// Theme engine for the immersive design system (Phase 10).
// Three modes: 'auto' (follow the OS), 'dark', 'light'. The chosen mode is
// persisted; the *resolved* theme (always 'dark' or 'light') is written to
// <html data-theme="..."> so the CSS in index.css only ever deals with two
// concrete themes. Mirrors the existing UnitsContext pattern.

const ThemeContext = createContext(null);

const STORAGE_KEY = 'gp-theme'; // 'auto' | 'dark' | 'light'

function systemPrefersDark() {
  return typeof window !== 'undefined'
    && window.matchMedia
    && window.matchMedia('(prefers-color-scheme: dark)').matches;
}

function resolve(mode) {
  if (mode === 'dark' || mode === 'light') return mode;
  return systemPrefersDark() ? 'dark' : 'light';
}

export function ThemeProvider({ children }) {
  const [mode, setMode] = useState(() => {
    const saved = typeof localStorage !== 'undefined' && localStorage.getItem(STORAGE_KEY);
    return saved === 'dark' || saved === 'light' || saved === 'auto' ? saved : 'auto';
  });
  const [resolved, setResolved] = useState(() => resolve(mode));

  // Apply the resolved theme to <html> and keep it in sync with the OS when
  // the mode is 'auto'.
  useEffect(() => {
    const apply = () => {
      const r = resolve(mode);
      setResolved(r);
      document.documentElement.dataset.theme = r;
      document.documentElement.style.colorScheme = r;
    };
    apply();
    localStorage.setItem(STORAGE_KEY, mode);

    if (mode === 'auto' && window.matchMedia) {
      const mq = window.matchMedia('(prefers-color-scheme: dark)');
      mq.addEventListener('change', apply);
      return () => mq.removeEventListener('change', apply);
    }
  }, [mode]);

  // Cycle auto -> light -> dark -> auto, so one button covers all three.
  const cycle = useCallback(() => {
    setMode((m) => (m === 'auto' ? 'light' : m === 'light' ? 'dark' : 'auto'));
  }, []);

  const value = useMemo(
    () => ({ mode, resolved, setMode, cycle }),
    [mode, resolved, cycle]
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme() {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error('useTheme must be used within a ThemeProvider');
  return ctx;
}
