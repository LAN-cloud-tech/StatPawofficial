import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';

interface ThemeContextType {
  darkMode: boolean;
  toggleDarkMode: () => void;
  textSize: 'sm' | 'md' | 'lg';
  setTextSize: (s: 'sm' | 'md' | 'lg') => void;
}
const ThemeContext = createContext<ThemeContextType | null>(null);

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [darkMode, setDarkMode] = useState(() => {
    if (typeof window !== 'undefined') {
      const stored = localStorage.getItem('statpaw-dark-mode');
      if (stored !== null) return stored === 'true';
      return window.matchMedia('(prefers-color-scheme: dark)').matches;
    }
    return false;
  });
  const [textSize, setTextSize] = useState<'sm' | 'md' | 'lg'>(() => {
    if (typeof window !== 'undefined') {
      return (localStorage.getItem('statpaw-text-size') as 'sm' | 'md' | 'lg') || 'md';
    }
    return 'md';
  });

  useEffect(() => {
    document.documentElement.classList.toggle('dark', darkMode);
    localStorage.setItem('statpaw-dark-mode', String(darkMode));
  }, [darkMode]);

  useEffect(() => {
    document.documentElement.setAttribute('data-text-size', textSize);
    localStorage.setItem('statpaw-text-size', textSize);
    // Apply base font size
    const sizes = { sm: '14px', md: '16px', lg: '18px' };
    document.documentElement.style.fontSize = sizes[textSize];
  }, [textSize]);

  return <ThemeContext.Provider value={{ darkMode, toggleDarkMode: () => setDarkMode(d => !d), textSize, setTextSize }}>{children}</ThemeContext.Provider>;
}
export function useTheme() { const ctx = useContext(ThemeContext); if (!ctx) throw new Error('useTheme must be used within ThemeProvider'); return ctx; }