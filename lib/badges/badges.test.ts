import { BadgeDef } from '../core/types';
import { BadgeStats, badgeProgress, evaluateBadges } from '.';

const defs: BadgeDef[] = [
  { id: 'b1', slug: 'first-step', nameTr: 'İlk Adım', descriptionTr: '', icon: '', rule: { type: 'words_learned', count: 5 } },
  { id: 'b2', slug: 'streak-3', nameTr: 'Ateş Başladı', descriptionTr: '', icon: '', rule: { type: 'streak', days: 3 } },
  { id: 'b3', slug: 'lightning', nameTr: 'Şimşek', descriptionTr: '', icon: '', rule: { type: 'match_fast', maxSeconds: 30 } },
  { id: 'b4', slug: 'early', nameTr: 'Erkenci', descriptionTr: '', icon: '', rule: { type: 'practice_time', before: '08:00' } },
  { id: 'b5', slug: 'night', nameTr: 'Gece Kuşu', descriptionTr: '', icon: '', rule: { type: 'practice_time', after: '23:00' } },
  { id: 'b6', slug: 'level-up', nameTr: 'Seviye Atladın', descriptionTr: '', icon: '', rule: { type: 'level_mastered', ratio: 0.8 } },
  { id: 'b7', slug: 'category-master', nameTr: 'Kategori Ustası', descriptionTr: '', icon: '', rule: { type: 'category_mastered' } },
  { id: 'b8', slug: 'ears', nameTr: 'Kulak Dolgunu', descriptionTr: '', icon: '', rule: { type: 'dialogs_completed', count: 25 } },
];

const base: BadgeStats = {
  wordsLearned: 0,
  longestStreak: 0,
  dialogsCompleted: 0,
  bestCleanMatchSeconds: null,
  masteredCategoryCount: 0,
  earliestPracticeMinute: null,
  latestPracticeMinute: null,
  levelRatios: {},
};

describe('rozet motoru (PLAN 5.10)', () => {
  it('hiçbir koşul yoksa rozet yok', () => {
    expect(evaluateBadges(defs, base, [])).toEqual([]);
  });

  it('koşullar sağlanınca rozetler kazanılır', () => {
    const s: BadgeStats = {
      wordsLearned: 5,
      longestStreak: 3,
      dialogsCompleted: 25,
      bestCleanMatchSeconds: 29,
      masteredCategoryCount: 1,
      earliestPracticeMinute: 7 * 60 + 59,
      latestPracticeMinute: 23 * 60,
      levelRatios: { preA1: 0.8 },
    };
    expect(evaluateBadges(defs, s, [])).toEqual(['b1', 'b2', 'b3', 'b4', 'b5', 'b6', 'b7', 'b8']);
  });

  it('kazanılmış rozet tekrar verilmez', () => {
    expect(evaluateBadges(defs, { ...base, wordsLearned: 10 }, ['b1'])).toEqual([]);
  });

  it('sınır değerler: 30 sn Şimşek değildir, 08:00 Erkenci değildir', () => {
    const got = evaluateBadges(defs, { ...base, bestCleanMatchSeconds: 30, earliestPracticeMinute: 480 }, []);
    expect(got).toEqual([]);
  });

  it('ilerleme yüzdesi', () => {
    expect(badgeProgress({ type: 'words_learned', count: 100 }, { ...base, wordsLearned: 25 })).toBe(0.25);
  });
});
