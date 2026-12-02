import { WidgetCard } from '../lib/daily-pack';
import { tr } from '../lib/i18n/tr';
import { AccentName, buildColors, ColorMode } from '../lib/theme/tokens';
import type { DailyWordProps, WidgetPalette, WidgetVariant } from './types';

/** Saf fonksiyon: günlük paket kartı -> widget props (testli). */

export function widgetPalette(mode: ColorMode, accent: AccentName, useAccent: boolean): WidgetPalette {
  const c = buildColors(mode, useAccent ? accent : 'graphite');
  return {
    bg: c.surface,
    fg: c.text,
    muted: c.textSecondary,
    accent: c.accentText,
    onAccent: c.onAccent,
    soft: c.accentSoft,
    success: c.success,
    danger: c.danger,
  };
}

export const WIDGET_LABELS = {
  ...tr.widget,
  sentence: tr.today.sentenceOfDay.toLocaleUpperCase('tr-TR'),
};

export function wordDeepLink(wordId: string): string {
  return `dailume://word/${encodeURIComponent(wordId)}?src=widget`;
}

export interface WidgetPropsInput {
  card: WidgetCard | null;
  cards: WidgetCard[];
  sentence: { en: string; tr: string } | null;
  streak: number;
  goalPct: number;
  variant: WidgetVariant;
  accent: AccentName;
  useAccent: boolean;
}

export function buildWidgetProps(i: WidgetPropsInput): DailyWordProps {
  const c = i.card;
  // Büyük boyut: bu karttan başlayarak günün 3 farklı kelimesi
  const startIdx = c ? Math.max(0, i.cards.findIndex((x) => x.wordId === c.wordId)) : 0;
  const top: { headword: string; meaning: string }[] = [];
  for (let k = 0; k < i.cards.length && top.length < 3; k++) {
    const x = i.cards[(startIdx + k) % i.cards.length];
    if (!top.some((t) => t.headword === x.headword)) top.push({ headword: x.headword, meaning: x.meaningTr });
  }
  return {
    variant: i.variant,
    wordId: c?.wordId ?? '',
    headword: c?.headword ?? '',
    pron: c?.trPronunciation ?? '',
    meaning: c?.meaningTr ?? '',
    example: c?.exampleEn ?? '',
    isNew: c?.isNew ?? false,
    revealed: false,
    quizQuestion: c?.quiz?.question ?? (c ? `${c.headword} ne demek?` : ''),
    quizOptions: c?.quiz ? [...c.quiz.options] : [],
    quizAnswer: c?.quiz?.answerIndex ?? 0,
    answered: -1,
    sentenceEn: i.sentence?.en ?? '',
    sentenceTr: i.sentence?.tr ?? '',
    topWords: top,
    streak: i.streak,
    goalPct: Math.round(Math.max(0, Math.min(1, i.goalPct)) * 100),
    light: widgetPalette('light', i.accent, i.useAccent),
    dark: widgetPalette('dark', i.accent, i.useAccent),
    labels: WIDGET_LABELS,
    url: c ? wordDeepLink(c.wordId) : 'dailume://',
  };
}
