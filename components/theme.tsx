import { createContext, ReactNode, useContext, useEffect, useMemo, useState } from 'react';
import { AccessibilityInfo, useColorScheme } from 'react-native';
import { useSettings } from '../features/settings/store';
import { buildTheme, resolveMode, Theme } from '../lib/theme/tokens';

const ThemeContext = createContext<Theme | null>(null);

/** Tema: ayarlar + sistem açık/koyu modu + sistem "hareketi azalt" ayarı. */
export function ThemeProvider({ children }: { children: ReactNode }) {
  const system = useColorScheme();
  const pref = useSettings((s) => s.theme);
  const accent = useSettings((s) => s.accent);
  const fontSize = useSettings((s) => s.fontSize);
  const cardStyle = useSettings((s) => s.cardStyle);
  const reduceMotionPref = useSettings((s) => s.reduceMotion);
  const [systemReduceMotion, setSystemReduceMotion] = useState(false);

  useEffect(() => {
    AccessibilityInfo.isReduceMotionEnabled().then(setSystemReduceMotion).catch(() => undefined);
    const sub = AccessibilityInfo.addEventListener('reduceMotionChanged', setSystemReduceMotion);
    return () => sub.remove();
  }, []);

  const theme = useMemo(
    () =>
      buildTheme({
        mode: resolveMode(pref, system === 'dark' ? 'dark' : 'light'),
        accent,
        fontSize,
        cardStyle,
        reduceMotion: reduceMotionPref || systemReduceMotion,
      }),
    [pref, system, accent, fontSize, cardStyle, reduceMotionPref, systemReduceMotion],
  );

  return <ThemeContext.Provider value={theme}>{children}</ThemeContext.Provider>;
}

export function useTheme(): Theme {
  const t = useContext(ThemeContext);
  if (!t) throw new Error('useTheme ThemeProvider içinde kullanılmalı');
  return t;
}

/** Tema'ya bağlı StyleSheet üretimi için yardımcı. */
export function useThemedStyles<T>(factory: (t: Theme) => T): T {
  const theme = useTheme();
  return useMemo(() => factory(theme), [theme, factory]);
}
