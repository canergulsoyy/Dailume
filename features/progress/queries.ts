import type { AppServices } from '../app/services';
import { Category, CefrLevel, LEVELS } from '../../lib/core/types';
import { isLearned } from '../../lib/srs';

/** Kategori ve seviye bazlı ilerleme (PLAN 5.8, 5.9). "Öğrenildi": state=review ve stability ≥ 21. */

export interface CategoryProgress {
  category: Category;
  total: number;
  learned: number;
  started: number;
}

export function categoryProgress(s: AppServices): CategoryProgress[] {
  const progress = s.user.getProgressMap();
  const words = s.content.getAllWords();
  return s.content
    .getCategories()
    .map((category) => {
      const list = words.filter((w) => w.categoryId === category.id);
      let learned = 0;
      let started = 0;
      for (const w of list) {
        const p = progress.get(w.id);
        if (p) started++;
        if (p && isLearned(p)) learned++;
      }
      return { category, total: list.length, learned, started };
    })
    .filter((c) => c.total > 0);
}

export function levelProgress(s: AppServices): { level: CefrLevel; total: number; learned: number }[] {
  const progress = s.user.getProgressMap();
  const words = s.content.getAllWords();
  return LEVELS.map((level) => {
    const list = words.filter((w) => w.level === level);
    return { level, total: list.length, learned: list.filter((w) => {
      const p = progress.get(w.id);
      return !!p && isLearned(p);
    }).length };
  }).filter((l) => l.total > 0);
}
