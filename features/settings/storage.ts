import { createMMKV } from 'react-native-mmkv';

/**
 * Küçük, senkron anahtar-değer deposu (PLAN 2.1: react-native-mmkv).
 * Tema, onboarding durumu, widget senkron zamanı ve bekleyen bildirim cevapları burada tutulur.
 * Testlerde ve native modül yoksa bellek içi yedeğe düşer.
 */

export interface KV {
  getString(key: string): string | undefined;
  set(key: string, value: string | number | boolean): void;
  remove(key: string): void;
}

function memoryKV(): KV {
  const m = new Map<string, string>();
  return {
    getString: (k) => m.get(k),
    set: (k, v) => void m.set(k, String(v)),
    remove: (k) => void m.delete(k),
  };
}

function createStorage(): KV {
  try {
    const s = createMMKV({ id: 'dailume' });
    return {
      getString: (k) => s.getString(k),
      set: (k, v) => s.set(k, v),
      remove: (k) => void s.remove(k),
    };
  } catch {
    return memoryKV();
  }
}

export const kv: KV = createStorage();

export function readJson<T>(key: string, fallback: T): T {
  const raw = kv.getString(key);
  if (!raw) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export function writeJson(key: string, value: unknown) {
  kv.set(key, JSON.stringify(value));
}

export const KEYS = {
  settings: 'settings.v1',
  contentVersion: 'content.version',
  widgetLastSync: 'widget.lastSync',
  widgetLastPackDate: 'widget.lastPackDate',
  pendingQuizAnswers: 'notifications.pendingQuiz',
  reviewSession: 'review.session',
  lastOpenAt: 'app.lastOpenAt',
} as const;
