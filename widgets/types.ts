/**
 * Widget props'ları. Widget izole bir runtime'da çalışır: modül sabitlerine, import edilen
 * değerlere veya uygulama durumuna erişemez. Metinler ve renkler dahil HER ŞEY props ile gelir
 * (PLAN 2.2). Bu dosya yalnızca tip içerir (derlemede silinir).
 */

export type WidgetVariant = 'word' | 'sentence' | 'quiz';

export interface WidgetPalette {
  bg: string;
  fg: string;
  muted: string;
  accent: string;
  onAccent: string;
  soft: string;
  success: string;
  danger: string;
}

export interface WidgetLabels {
  show: string;
  streakDays: string;
  goal: string;
  correct: string;
  wrong: string;
  sentence: string;
  empty: string;
  newWord: string;
  review: string;
}

export interface DailyWordProps {
  variant: WidgetVariant;
  wordId: string;
  headword: string;
  pron: string;
  meaning: string;
  example: string;
  isNew: boolean;
  /** iOS 17+ "Göster" butonu; false iken küçük boyutta anlam gizli */
  revealed: boolean;
  quizQuestion: string;
  quizOptions: string[];
  quizAnswer: number;
  /** -1: cevaplanmadı, aksi halde seçilen şık */
  answered: number;
  sentenceEn: string;
  sentenceTr: string;
  /** Büyük boyut: günün 3 kelimesi */
  topWords: { headword: string; meaning: string }[];
  streak: number;
  /** 0..100 */
  goalPct: number;
  light: WidgetPalette;
  dark: WidgetPalette;
  labels: WidgetLabels;
  /** Dokununca açılacak derin bağlantı (dailume://word/<id>?src=widget) */
  url: string;
}
