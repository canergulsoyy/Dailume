import { addUserInteractionListener } from 'expo-widgets';
import { Platform } from 'react-native';
import { addDays, dayKey, daysBetween } from '../lib/core/date';
import { buildTimeline, currentCardIndex, DEFAULT_ROTATION, RotationSettings, shownCardIndices } from '../lib/daily-pack/widget-schedule';
import { displayStreak, goalProgress } from '../lib/progress';
import type { AppServices } from '../features/app/services';
import { getSettings } from '../features/settings/store';
import { KEYS, kv } from '../features/settings/storage';
import DailyWord from './DailyWordWidget';
import { buildWidgetProps } from './props';

/**
 * Günlük paket -> widget (PLAN 2.2, Faz 4):
 * - iOS: 08:00–22:00 arasına yayılmış updateTimeline girişleri (uygulama açılmadan kart değişir)
 * - Android: timeline yok; o anki kart updateSnapshot ile yazılır
 * Uygulama açılışında, bildirim etkileşiminde ve arka plan görevinde çağrılır.
 */

const LAST_SNAPSHOT_WORD = 'widget.lastSnapshotWord';

export function rotationSettings(): RotationSettings {
  return { ...DEFAULT_ROTATION, intervalMinutes: getSettings().widgetIntervalMinutes || DEFAULT_ROTATION.intervalMinutes };
}

/** Son senkrondan bu yana widget'ta gösterilmiş kelimeleri word_seen olarak kaydeder (PLAN 5.2). */
export function recordWidgetSeen(s: AppServices, now: Date) {
  if (!getSettings().widgetAdded) return;
  const lastRaw = kv.getString(KEYS.widgetLastSync);
  if (!lastRaw) return;
  const last = new Date(lastRaw);
  if (Platform.OS === 'android') {
    const wordId = kv.getString(LAST_SNAPSHOT_WORD);
    if (wordId) s.learning.markSeen(wordId, 'widget', now);
    return;
  }
  const rotation = rotationSettings();
  const firstDay = dayKey(last);
  const span = Math.min(3, Math.max(0, daysBetween(firstDay, dayKey(now))));
  for (let d = 0; d <= span; d++) {
    const day = addDays(firstDay, d);
    const pack = s.user.getPack(day);
    if (!pack || pack.cards.length === 0) continue;
    for (const idx of shownCardIndices(day, pack.cards.length, rotation, last, now)) {
      s.learning.markSeen(pack.cards[idx].wordId, 'widget', now);
    }
  }
}

export function syncWidget(s: AppServices, now: Date = new Date(), opts: { recordSeen?: boolean } = {}) {
  try {
    if (opts.recordSeen !== false) recordWidgetSeen(s, now);
    const settings = getSettings();
    const day = dayKey(now);
    const pack = s.learning.ensureDailyPack(day);
    const sentenceRow = pack.sentenceId ? s.content.getSentence(pack.sentenceId) : undefined;
    const stat = s.user.getDailyStat(day);
    const goal = goalProgress(stat, s.learning.goalTargets(day)).total;
    const streak = displayStreak(s.user.getStreak(), day);
    const rotation = rotationSettings();
    const toProps = (_c: unknown, index: number) =>
      buildWidgetProps({
        card: pack.cards[index] ?? null,
        cards: pack.cards,
        sentence: sentenceRow ? { en: sentenceRow.textEn, tr: sentenceRow.textTr } : null,
        streak,
        goalPct: goal,
        variant: settings.widgetVariant,
        accent: settings.accent,
        useAccent: settings.widgetUseAccent,
      });

    if (Platform.OS === 'ios') {
      const entries = buildTimeline(day, pack.cards, rotation, toProps, now);
      if (entries.length > 0) DailyWord.updateTimeline(entries);
      else DailyWord.updateSnapshot(toProps(null, 0));
    } else if (Platform.OS === 'android') {
      const idx = currentCardIndex(now, pack.cards.length, rotation);
      DailyWord.updateSnapshot(toProps(null, Math.max(0, idx)));
      if (idx >= 0) kv.set(LAST_SNAPSHOT_WORD, pack.cards[idx].wordId);
    }
    kv.set(KEYS.widgetLastSync, now.toISOString());
    kv.set(KEYS.widgetLastPackDate, day);
  } catch (e) {
    console.warn('widget senkronu başarısız', e);
  }
}

/** Şu an widget'ta görünen kelime (derin bağlantı çalışmazsa Bugün ekranında gösterilir). */
export function currentWidgetWordId(s: AppServices, now: Date = new Date()): string | null {
  const pack = s.user.getPack(dayKey(now));
  if (!pack || pack.cards.length === 0) return null;
  return pack.cards[Math.max(0, currentCardIndex(now, pack.cards.length, rotationSettings()))].wordId;
}

/**
 * Widget etkileşimleri (iOS 17+ butonları). Yalnızca uygulama süreci canlıyken tetiklenir;
 * durum senkronu içindir (PLAN 2.2 madde 5).
 */
export function listenWidgetInteractions(getServices: () => AppServices | null) {
  return addUserInteractionListener((event) => {
    if (event.source !== 'DailyWord') return;
    const s = getServices();
    if (!s) return;
    const now = new Date(event.timestamp || Date.now());
    getSettings().widgetAdded || getSettings().set({ widgetAdded: true });
    const wordId = currentWidgetWordId(s, now);
    if (!wordId) return;
    if (event.target === 'reveal') s.learning.markSeen(wordId, 'widget', now);
    if (event.target === 'quiz-0' || event.target === 'quiz-1') {
      const pack = s.user.getPack(dayKey(now));
      const card = pack?.cards.find((c) => c.wordId === wordId);
      if (card?.quiz) s.learning.answerExternalQuiz(wordId, Number(event.target.slice(-1)) === card.quiz.answerIndex, 'widget', now);
    }
  });
}
