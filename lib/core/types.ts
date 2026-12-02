/**
 * Domain tipleri. lib/ katmanı bu tipleri kullanır; DB satırları repository'lerde
 * bu tiplere dönüştürülür. React veya Expo import edilmez.
 */

export type CefrLevel = 'preA1' | 'A1' | 'A2' | 'B1' | 'B2' | 'C1';
export const LEVELS: CefrLevel[] = ['preA1', 'A1', 'A2', 'B1', 'B2', 'C1'];
export const LEVEL_LABEL: Record<CefrLevel, string> = {
  preA1: 'Pre-A1',
  A1: 'A1',
  A2: 'A2',
  B1: 'B1',
  B2: 'B2',
  C1: 'C1',
};
export const levelIndex = (l: CefrLevel) => LEVELS.indexOf(l);

export type PartOfSpeech =
  | 'noun'
  | 'verb'
  | 'adjective'
  | 'adverb'
  | 'pronoun'
  | 'preposition'
  | 'conjunction'
  | 'interjection'
  | 'determiner'
  | 'number'
  | 'phrase';

export type Goal = 'work' | 'travel' | 'exam' | 'general';

export interface Category {
  id: string;
  slug: string;
  nameTr: string;
  icon: string;
  color: string;
  order: number;
  levelMin: CefrLevel;
}

export interface WordSense {
  id: string;
  wordId: string;
  meaningTr: string;
  exampleEn: string;
  exampleTr: string;
  order: number;
}

export interface Word {
  id: string;
  headword: string;
  pos: PartOfSpeech;
  level: CefrLevel;
  categoryId: string;
  frequencyRank: number;
  ipaUs: string;
  ipaUk: string;
  trPronunciation: string;
  meaningTr: string;
  meaningEn: string;
  notesTr: string | null;
  audioUs: string | null;
  audioUk: string | null;
}

export interface Sentence {
  id: string;
  textEn: string;
  textTr: string;
  trPronunciation: string;
  level: CefrLevel;
  audio: string | null;
  wordIds: string[];
  /** Cümle tamamlama oyunu için alternatif doğru diziler */
  altEn?: string[];
}

export interface Dialog {
  id: string;
  titleTr: string;
  scene: string;
  level: CefrLevel;
  categoryId: string;
  durationSec: number;
  audio: string | null;
}

export interface DialogLine {
  id: string;
  dialogId: string;
  order: number;
  speaker: string;
  textEn: string;
  textTr: string;
  trPronunciation: string;
  audio: string | null;
  startMs: number | null;
  endMs: number | null;
}

export interface DialogQuestion {
  id: string;
  dialogId: string;
  order: number;
  promptTr: string;
  options: string[];
  answerIndex: number;
}

export interface BadgeDef {
  id: string;
  slug: string;
  nameTr: string;
  descriptionTr: string;
  rule: BadgeRule;
  icon: string;
}

/** Rozet kuralları veri olarak tanımlanır (PLAN 5.10). */
export type BadgeRule =
  | { type: 'words_learned'; count: number }
  | { type: 'streak'; days: number }
  | { type: 'dialogs_completed'; count: number }
  | { type: 'match_fast'; maxSeconds: number }
  | { type: 'category_mastered' }
  | { type: 'practice_time'; before?: string; after?: string }
  | { type: 'level_mastered'; ratio: number };

// --- Kullanıcı verisi ---

export type SrsState = 'new' | 'learning' | 'review' | 'relearning';
export type Rating = 'again' | 'hard' | 'good' | 'easy';
export type ReviewSource = 'review' | 'game' | 'widget' | 'notification' | 'app';

export interface WordProgress {
  wordId: string;
  state: SrsState;
  due: string | null; // UTC ISO
  stability: number;
  /** FSRS-7 hızlı unutma bileşeni */
  stabilityFast: number;
  difficulty: number;
  reps: number;
  lapses: number;
  learningStep: number;
  scheduledDays: number;
  lastReview: string | null;
  firstSeen: string | null;
  masteredAt: string | null;
}

export interface ReviewLogEntry {
  id: string;
  wordId: string;
  rating: Rating | null; // null => yalnızca görülme/olay kaydı
  source: ReviewSource;
  event: LearningEvent;
  elapsedMs: number;
  reviewedAt: string;
}

/** PLAN 1.1'deki öğrenme döngüsü olayları. */
export type LearningEvent =
  | 'word_seen'
  | 'word_opened'
  | 'audio_played'
  | 'recall_answered'
  | 'game_answered'
  | 'dialog_completed';

export interface Profile {
  id: string;
  level: CefrLevel;
  goal: Goal;
  dailyNewWords: number;
  focusCategoryIds: string[];
  createdAt: string;
  updatedAt: string;
}

export interface DailyStat {
  date: string; // DayKey
  newWords: number;
  reviews: number;
  minutes: number;
  xp: number;
  goalMet: boolean;
}

export interface Streak {
  current: number;
  longest: number;
  lastActiveDate: string | null; // DayKey
  freezes: number;
}
