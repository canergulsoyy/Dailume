import { ensureMode as prepareAudio } from '../../lib/audio';
import { initAnalytics, trackRetention } from '../analytics';
import { KEYS, kv } from '../settings/storage';
import { processPendingQuizAnswers } from '../../notifications/responses';
import { rescheduleNotifications } from '../../notifications/schedule';
import { registerBackgroundTasks } from '../../tasks/background';
import { syncWidget } from '../../widgets/sync';
import type { AppServices } from './services';

/**
 * Açılışta ve ön plana dönüşte: bekleyen bildirim cevapları -> günlük paket -> widget
 * (görülen kartlar word_seen olarak kaydedilir) -> 3 günlük bildirim planı.
 */
export async function runStartup(s: AppServices, opts: { registerTasks?: boolean } = {}) {
  const now = new Date();
  initAnalytics();
  void prepareAudio();
  trackRetention(s.user.getProfile()?.createdAt, now);
  processPendingQuizAnswers(s);
  s.learning.ensureDailyPack();
  syncWidget(s, now, { recordSeen: true });
  kv.set(KEYS.lastOpenAt, now.toISOString());
  await rescheduleNotifications(s, now);
  if (opts.registerTasks) await registerBackgroundTasks();
}
