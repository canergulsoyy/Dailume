/**
 * Bileşen testleri için native modül sahteleri (jest-expo ortamında native kod yoktur).
 * Saf lib/ testleri bu sahtelerden etkilenmez.
 */
/* eslint-disable @typescript-eslint/no-require-imports */

// Reanimated 4'ün resmi mock'u jest-expo ortamında native CSS işleyicisi istiyor; uygulamanın kullandığı
// küçük API yüzeyi için minimal sahte: animasyonlar anında son değere gider.
jest.mock('react-native-reanimated', () => {
  const { View } = require('react-native');
  const sv = <T,>(initial: T) => {
    const box = { value: initial, get: () => box.value, set: (v: T) => (box.value = v) };
    return box;
  };
  const entering = { delay: () => entering, duration: () => entering };
  return {
    __esModule: true,
    default: { View },
    View,
    useSharedValue: sv,
    useAnimatedStyle: (fn: () => object) => fn(),
    withTiming: <T,>(v: T) => v,
    withSequence: <T,>(...v: T[]) => v[v.length - 1],
    FadeIn: entering,
    FadeInUp: entering,
    FadeOutUp: entering,
  };
});
jest.mock('react-native-worklets', () => ({}));
jest.mock('react-native-safe-area-context', () => require('react-native-safe-area-context/jest/mock').default);
require('react-native-gesture-handler/jestSetup');

jest.mock('expo-haptics', () => ({
  selectionAsync: jest.fn(() => Promise.resolve()),
  impactAsync: jest.fn(() => Promise.resolve()),
  notificationAsync: jest.fn(() => Promise.resolve()),
  ImpactFeedbackStyle: { Light: 'light', Medium: 'medium', Heavy: 'heavy' },
  NotificationFeedbackType: { Success: 'success', Warning: 'warning', Error: 'error' },
}));

jest.mock('expo-speech', () => ({ speak: jest.fn(), stop: jest.fn(() => Promise.resolve()) }));

jest.mock('expo-audio', () => ({
  createAudioPlayer: jest.fn(() => ({
    addListener: jest.fn(() => ({ remove: jest.fn() })),
    replace: jest.fn(),
    setPlaybackRate: jest.fn(),
    play: jest.fn(),
    pause: jest.fn(),
    remove: jest.fn(),
    currentTime: 0,
    playing: false,
  })),
  setAudioModeAsync: jest.fn(() => Promise.resolve()),
  preload: jest.fn(() => Promise.resolve()),
}));

jest.mock('expo-file-system', () => ({
  File: jest.fn().mockImplementation(() => ({ exists: false, uri: '' })),
  Paths: { document: {} },
}));

jest.mock('expo-linear-gradient', () => {
  const { View } = require('react-native');
  return { LinearGradient: View };
});

jest.mock('react-native-mmkv', () => ({
  createMMKV: () => {
    throw new Error('test ortamında MMKV yok; bellek içi depo kullanılır');
  },
}));

jest.mock('expo-router', () => {
  const React = require('react');
  const router = { push: jest.fn(), back: jest.fn(), replace: jest.fn() };
  const Stack = Object.assign(() => null, { Screen: () => null, Protected: ({ children }: { children: unknown }) => children });
  return {
    useRouter: () => router,
    router,
    useLocalSearchParams: jest.fn(() => ({})),
    useFocusEffect: (cb: () => void) => React.useEffect(cb, [cb]),
    Stack,
    Link: ({ children }: { children: unknown }) => children,
  };
});
