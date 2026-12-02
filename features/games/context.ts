import type { AppServices } from '../app/services';
import { addDays, dayKey } from '../../lib/core/date';
import { createRng } from '../../lib/core/random';
import { GameContext, selectGameWords } from '../../lib/games';

/**
 * Oyun bağlamı: öncelik zamanı gelmiş tekrarlar -> son 7 günde öğrenilenler -> seçili kategori
 * (PLAN 5.7). Yeterli kelime yoksa kullanıcının seviyesindeki sık kelimelerle tamamlanır.
 */
export function buildGameContext(s: AppServices, opts: { categoryId?: string; seed: string }): GameContext {
  const now = new Date();
  const today = dayKey(now);
  const profile = s.user.getProfile();
  const level = profile?.level ?? 'preA1';
  const due = s.content.getWordsByIds(s.user.getDue(now, 30).map((p) => p.wordId));
  const recentRows = s.user.getRecentlyStarted(new Date(now.getTime() - 7 * 86_400_000).toISOString());
  const recentWords = s.content.getWordsByIds(recentRows.map((r) => r.wordId));
  const recent = recentWords.map((w) => ({ word: w, firstSeen: dayKey(new Date(recentRows.find((r) => r.wordId === w.id)!.firstSeen)) }));
  const levelWords = s.content.getWordsUpToLevel(level);
  const category = opts.categoryId ? s.content.getWordsByCategory(opts.categoryId) : levelWords.slice(0, 60);
  let pool = selectGameWords({ due, recent, category, today, limit: 40, rng: createRng(opts.seed) });
  if (pool.length < 12) {
    const ids = new Set(pool.map((w) => w.id));
    pool = [...pool, ...levelWords.filter((w) => !ids.has(w.id)).slice(0, 12 - pool.length)];
  }
  // Kategori oyununda yalnızca o kategori
  if (opts.categoryId) pool = pool.filter((w) => w.categoryId === opts.categoryId).concat(category.filter((w) => !pool.some((p) => p.id === w.id)));
  return {
    pool,
    allWords: levelWords.length >= 20 ? levelWords : s.content.getAllWords(),
    senses: s.content.getAllSenses(),
    sentences: s.content.getSentencesUpToLevel(level),
  };
}

export const gameSeed = () => `${addDays(dayKey(new Date()), 0)}:${Date.now()}`;
