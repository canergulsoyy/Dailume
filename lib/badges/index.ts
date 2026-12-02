import { parseHm } from '../core/date';
import { BadgeDef, BadgeRule } from '../core/types';

/**
 * Rozet kural motoru (PLAN 5.10). Kurallar badges_def.rule_json içinde veridir;
 * her review_log yazmasından sonra değerlendirilir.
 */

export interface BadgeStats {
  wordsLearned: number;
  longestStreak: number;
  dialogsCompleted: number;
  /** Hatasız bitirilen en hızlı eşleştirme (sn), yoksa null */
  bestCleanMatchSeconds: number | null;
  masteredCategoryCount: number;
  /** Alıştırma yapılan en erken/en geç yerel dakika (gün içi) */
  earliestPracticeMinute: number | null;
  latestPracticeMinute: number | null;
  /** Seviye bazlı öğrenilen oranı 0..1 */
  levelRatios: Record<string, number>;
}

export function isRuleSatisfied(rule: BadgeRule, s: BadgeStats): boolean {
  switch (rule.type) {
    case 'words_learned':
      return s.wordsLearned >= rule.count;
    case 'streak':
      return s.longestStreak >= rule.days;
    case 'dialogs_completed':
      return s.dialogsCompleted >= rule.count;
    case 'match_fast':
      return s.bestCleanMatchSeconds !== null && s.bestCleanMatchSeconds < rule.maxSeconds;
    case 'category_mastered':
      return s.masteredCategoryCount >= 1;
    case 'practice_time':
      if (rule.before) return s.earliestPracticeMinute !== null && s.earliestPracticeMinute < parseHm(rule.before);
      if (rule.after) return s.latestPracticeMinute !== null && s.latestPracticeMinute >= parseHm(rule.after);
      return false;
    case 'level_mastered':
      return Object.values(s.levelRatios).some((r) => r >= rule.ratio);
    default:
      return false;
  }
}

/** Yeni kazanılan rozet kimlikleri. */
export function evaluateBadges(defs: BadgeDef[], stats: BadgeStats, earned: Iterable<string>): string[] {
  const have = new Set(earned);
  return defs.filter((d) => !have.has(d.id) && isRuleSatisfied(d.rule, stats)).map((d) => d.id);
}

/** Kilitli rozet için ilerleme 0..1 (UI ipucu). */
export function badgeProgress(rule: BadgeRule, s: BadgeStats): number {
  const f = (v: number, t: number) => Math.max(0, Math.min(1, v / t));
  switch (rule.type) {
    case 'words_learned':
      return f(s.wordsLearned, rule.count);
    case 'streak':
      return f(s.longestStreak, rule.days);
    case 'dialogs_completed':
      return f(s.dialogsCompleted, rule.count);
    case 'level_mastered':
      return f(Math.max(0, ...Object.values(s.levelRatios)), rule.ratio);
    default:
      return isRuleSatisfied(rule, s) ? 1 : 0;
  }
}
