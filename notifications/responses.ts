import * as Notifications from 'expo-notifications';
import type { AppServices } from '../features/app/services';
import { KEYS, readJson, writeJson } from '../features/settings/storage';
import { tr } from '../lib/i18n/tr';
import { QUIZ_ACTION_PREFIX } from './categories';
import type { NotificationData } from './schedule';

/**
 * Bildirim cevapları (PLAN 5.3): mini sınav butonları uygulama açılmadan review_log'a yazılır;
 * veritabanı açılamıyorsa cevap kuyruğa alınır ve sonraki açılışta işlenir.
 */

export interface PendingQuizAnswer {
  notificationId: string;
  wordId: string;
  correct: boolean;
  at: string;
}

const PROCESSED_KEY = 'notifications.processed';

function alreadyProcessed(id: string): boolean {
  const list = readJson<string[]>(PROCESSED_KEY, []);
  if (list.includes(id)) return true;
  writeJson(PROCESSED_KEY, [...list.slice(-50), id]);
  return false;
}

export function queueQuizAnswer(a: PendingQuizAnswer) {
  writeJson(KEYS.pendingQuizAnswers, [...readJson<PendingQuizAnswer[]>(KEYS.pendingQuizAnswers, []), a]);
}

export function processPendingQuizAnswers(s: AppServices): number {
  const pending = readJson<PendingQuizAnswer[]>(KEYS.pendingQuizAnswers, []);
  if (pending.length === 0) return 0;
  for (const a of pending) s.learning.answerExternalQuiz(a.wordId, a.correct, 'notification', new Date(a.at));
  writeJson(KEYS.pendingQuizAnswers, []);
  return pending.length;
}

export interface ResponseOutcome {
  /** Varsayılan dokunuş: açılacak ekran */
  url?: string;
  quiz?: { correct: boolean; answer: string };
}

/** Bildirim cevabını yorumlar; mini sınavı kaydeder (veya kuyruğa alır). */
export function handleNotificationResponse(response: Notifications.NotificationResponse, s: AppServices | null): ResponseOutcome {
  const req = response.notification.request;
  const data = (req.content.data ?? {}) as Partial<NotificationData>;
  const action = response.actionIdentifier;

  if (action.startsWith(QUIZ_ACTION_PREFIX) && data.wordId && data.quizOptions) {
    const key = `${req.identifier}:${action}`;
    const choice = Number(action.slice(QUIZ_ACTION_PREFIX.length));
    const correct = choice === data.quizAnswer;
    const answer = data.quizOptions[data.quizAnswer ?? 0];
    if (!alreadyProcessed(key)) {
      const at = new Date();
      if (s) s.learning.answerExternalQuiz(data.wordId, correct, 'notification', at);
      else queueQuizAnswer({ notificationId: req.identifier, wordId: data.wordId, correct, at: at.toISOString() });
      // Sonucu hemen göster (uygulama açılmadan).
      Notifications.scheduleNotificationAsync({
        content: { title: correct ? tr.notifications.quizCorrect : tr.notifications.quizWrong(answer), body: '' },
        trigger: null,
      }).catch(() => undefined);
    }
    return { quiz: { correct, answer } };
  }

  if (action === Notifications.DEFAULT_ACTION_IDENTIFIER && typeof data.url === 'string') {
    if (s && data.wordId && data.kind === 'word') s.learning.markSeen(data.wordId, 'notification');
    return { url: data.url };
  }
  return {};
}
