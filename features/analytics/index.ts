import * as Sentry from '@sentry/react-native';
import PostHog from 'posthog-react-native';
import { getSettings, useSettings } from '../settings/store';
import { kv } from '../settings/storage';

/**
 * Analitik ve çökme takibi (PLAN 8.2, Faz 7).
 * - Yalnızca açık rıza (KVKK) ile çalışır; varsayılan kapalı.
 * - Kişisel veri gönderilmez; içerikten yalnızca kelime kimlikleri ve olay sayıları.
 * - Anahtarlar ortam değişkenlerinden gelir (EXPO_PUBLIC_POSTHOG_KEY, EXPO_PUBLIC_SENTRY_DSN);
 *   tanımlı değilse hiçbir şey gönderilmez.
 */

export type AnalyticsEvent =
  // Huni
  | 'onboarding_completed'
  | 'notification_permission'
  | 'widget_added'
  | 'first_word_learned'
  | 'day1_retained'
  | 'day7_retained'
  | 'day30_retained'
  // Öğrenme
  | 'word_seen'
  | 'recall_answered'
  | 'game_finished'
  | 'dialog_completed'
  // Performans
  | 'app_ready';

export type EventProps = Record<string, string | number | boolean | null>;

const POSTHOG_KEY = process.env.EXPO_PUBLIC_POSTHOG_KEY;
const POSTHOG_HOST = process.env.EXPO_PUBLIC_POSTHOG_HOST ?? 'https://eu.i.posthog.com';
const SENTRY_DSN = process.env.EXPO_PUBLIC_SENTRY_DSN;

let posthog: PostHog | null = null;
let sentryReady = false;

const consented = () => getSettings().analyticsConsent === true;

export function initAnalytics() {
  if (SENTRY_DSN && !sentryReady) {
    sentryReady = true;
    Sentry.init({
      dsn: SENTRY_DSN,
      sendDefaultPii: false,
      // Rıza yoksa olay gönderilmez (rıza sonradan verilirse anında etkinleşir)
      beforeSend: (event) => (consented() ? event : null),
      tracesSampleRate: 0,
    });
  }
  if (POSTHOG_KEY && consented() && !posthog) {
    posthog = new PostHog(POSTHOG_KEY, {
      host: POSTHOG_HOST,
      captureAppLifecycleEvents: true,
      disableGeoip: true,
    });
  }
}

export function track(event: AnalyticsEvent, props?: EventProps) {
  if (!consented() || !posthog) return;
  posthog.capture(event, props ?? undefined);
}

export function setAnalyticsConsent(value: boolean) {
  useSettings.getState().set({ analyticsConsent: value });
  if (value) {
    initAnalytics();
    posthog?.optIn().catch(() => undefined);
  } else {
    posthog?.optOut().catch(() => undefined);
  }
}

/** Gün 1/7/30 tutunma olayları (her biri bir kez). */
export function trackRetention(createdAtIso: string | undefined, now: Date) {
  if (!createdAtIso) return;
  const days = Math.floor((now.getTime() - new Date(createdAtIso).getTime()) / 86_400_000);
  for (const d of [1, 7, 30] as const) {
    const key = `analytics.retained.${d}`;
    if (days >= d && !kv.getString(key)) {
      kv.set(key, '1');
      track(`day${d}_retained`);
    }
  }
}

export const captureError = (e: unknown) => {
  if (sentryReady && consented()) Sentry.captureException(e);
};
