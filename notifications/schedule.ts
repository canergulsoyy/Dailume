import * as Notifications from 'expo-notifications';
import type { AppServices } from '../features/app/services';
import { getSettings } from '../features/settings/store';
import { addDays, dayKey, parseDayKey, parseHm } from '../lib/core/date';
import { hashString } from '../lib/core/random';
import { diffSchedule, notificationSignature, PLAN_DAYS, planNotifications, PlannedNotification, quizCategoryFor } from '../lib/scheduler';
import { readJson, writeJson } from '../features/settings/storage';
import { CHANNEL_ID, configureNotifications, getPermissionState, pruneQuizCategories, setQuizCategory } from './categories';

/**
 * expo-notifications ince adaptörü (PLAN 7.3 Faz 5). Planlama mantığı lib/scheduler'da saf
 * fonksiyondur; burada yalnızca girdiler toplanır ve plan sisteme yazılır.
 * Her açılışta ve arka plan görevinde ileriye dönük 3 günlük plan yeniden kurulur.
 */

export interface NotificationData extends Record<string, unknown> {
  url: string;
  kind: PlannedNotification['kind'];
  wordId?: string;
  quizOptions?: [string, string];
  quizAnswer?: 0 | 1;
}

export function buildPlan(s: AppServices, now: Date): PlannedNotification[] {
  const settings = getSettings();
  const today = dayKey(now);
  const streak = s.user.getStreak();
  const days = Array.from({ length: PLAN_DAYS }, (_, d) => {
    const date = addDays(today, d);
    const pack = d === 0 ? s.learning.ensureDailyPack(date) : s.learning.previewDailyPack(date);
    const dialog = pack.dialogId ? s.content.getDialog(pack.dialogId) : undefined;
    return { date, cards: pack.cards, dialog: dialog ? { id: dialog.id, titleTr: dialog.titleTr, durationSec: dialog.durationSec } : null };
  });
  const dueCountByDay = Object.fromEntries(days.map((d) => [d.date, s.user.countDue(parseDayKey(addDays(d.date, 1)))]));
  return planNotifications({
    now,
    settings: { perDay: settings.notificationsPerDay, quietStart: parseHm(settings.quietStart), quietEnd: parseHm(settings.quietEnd) },
    lastActiveDate: streak.lastActiveDate,
    activeToday: streak.lastActiveDate === today,
    streak: streak.current,
    dueCountByDay,
    days,
  });
}

let running: Promise<number> | null = null;

/** Sistemde kurulu bildirimlerin imzaları (kimlik -> imza); değişmeyenler yeniden kurulmaz. */
const INSTALLED_KEY = 'notifications.installed';

async function installedSignatures(): Promise<Record<string, string>> {
  const stored = readJson<Record<string, string>>(INSTALLED_KEY, {});
  const scheduled = await Notifications.getAllScheduledNotificationsAsync().catch(() => []);
  // Sistem tarafından teslim edilmiş/silinmiş olanlar kurulu sayılmaz; imzası bilinmeyenler iptal edilir.
  return Object.fromEntries(scheduled.map((r) => [r.identifier, stored[r.identifier] ?? '']));
}

/**
 * 3 günlük planı sisteme yansıtır; kurulu bildirim sayısını döndürür. Eşzamanlı çağrılar birleştirilir.
 * Artımlıdır: yalnızca değişen veya eksik bildirimler iptal edilip kurulur.
 */
export function rescheduleNotifications(s: AppServices, now: Date = new Date()): Promise<number> {
  if (running) return running;
  running = (async () => {
    try {
      await configureNotifications();
      const permission = await getPermissionState();
      getSettings().set({ notificationPermission: permission });
      const plan = permission === 'granted' && getSettings().notificationsPerDay > 0 ? buildPlan(s, now) : [];
      const installed = await installedSignatures();
      const diff = diffSchedule(plan, installed);
      for (const id of diff.cancel) await Notifications.cancelScheduledNotificationAsync(id).catch(() => undefined);

      const next: Record<string, string> = {};
      for (const id of diff.keep) next[id] = installed[id];
      const categoriesInUse = new Set<string>();
      for (const n of plan) if (n.quiz) categoriesInUse.add(quizCategoryFor(n, hashString));

      for (const n of diff.add) {
        let categoryIdentifier: string | undefined;
        if (n.quiz) {
          categoryIdentifier = quizCategoryFor(n, hashString);
          await setQuizCategory(categoryIdentifier, n.quiz.options);
        }
        const data: NotificationData = {
          url: n.url,
          kind: n.kind,
          wordId: n.wordId,
          quizOptions: n.quiz?.options,
          quizAnswer: n.quiz?.answerIndex,
        };
        await Notifications.scheduleNotificationAsync({
          identifier: n.id,
          content: { title: n.title, body: n.body, data, categoryIdentifier },
          trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: n.date, channelId: CHANNEL_ID },
        });
        next[n.id] = notificationSignature(n);
      }
      writeJson(INSTALLED_KEY, next);
      await pruneQuizCategories(categoriesInUse);
      return plan.length;
    } catch (e) {
      console.warn('bildirim planı kurulamadı', e);
      return 0;
    } finally {
      running = null;
    }
  })();
  return running;
}
