import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { AccentName, CardStyle, FontSizePreference, ThemePreference } from '../../lib/theme/tokens';
import { KEYS, kv } from './storage';

/** Kullanıcı ayarları (MMKV'de kalıcı). Öğrenme profili (seviye, hedef) user.db'dedir. */

export type WidgetVariant = 'word' | 'sentence' | 'quiz';
export type AccentPref = 'us' | 'uk';

export interface SettingsState {
  onboardingDone: boolean;
  theme: ThemePreference;
  accent: AccentName;
  fontSize: FontSizePreference;
  cardStyle: CardStyle;
  reduceMotion: boolean;

  notificationsPerDay: number;
  quietStart: string; // 'HH:MM'
  quietEnd: string;
  notificationPermission: 'unknown' | 'granted' | 'denied';

  widgetVariant: WidgetVariant;
  widgetIntervalMinutes: number;
  widgetUseAccent: boolean;
  widgetAdded: boolean;

  audioAccent: AccentPref;
  autoPlayAudio: boolean;

  analyticsConsent: boolean | null;

  set: (patch: Partial<Omit<SettingsState, 'set' | 'reset'>>) => void;
  reset: () => void;
}

export const DEFAULT_SETTINGS = {
  onboardingDone: false,
  theme: 'system' as ThemePreference,
  accent: 'ocean' as AccentName,
  fontSize: 'normal' as FontSizePreference,
  cardStyle: 'flat' as CardStyle,
  reduceMotion: false,
  notificationsPerDay: 4,
  quietStart: '22:30',
  quietEnd: '08:00',
  notificationPermission: 'unknown' as const,
  widgetVariant: 'word' as WidgetVariant,
  widgetIntervalMinutes: 90,
  widgetUseAccent: true,
  widgetAdded: false,
  audioAccent: 'us' as AccentPref,
  autoPlayAudio: false,
  analyticsConsent: null,
};

export const useSettings = create<SettingsState>()(
  persist(
    (set) => ({
      ...DEFAULT_SETTINGS,
      set: (patch) => set(patch),
      reset: () => set(DEFAULT_SETTINGS),
    }),
    {
      name: KEYS.settings,
      storage: createJSONStorage(() => ({
        getItem: (k) => kv.getString(k) ?? null,
        setItem: (k, v) => kv.set(k, v),
        removeItem: (k) => kv.remove(k),
      })),
      partialize: ({ set: _s, reset: _r, ...rest }) => rest,
    },
  ),
);

/** React dışı (arka plan görevi, bildirim işleyici) için anlık ayarlar. */
export const getSettings = () => useSettings.getState();
