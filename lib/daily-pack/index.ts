import { DayKey } from '../core/date';
import { createRng, sample, shuffle } from '../core/random';
import { Dialog, Sentence, Word, WordSense } from '../core/types';

/**
 * Günlük paket (PLAN 5.1): Bugün ekranı, widget ve bildirimler aynı paketi kullanır.
 * Deterministik: aynı gün + aynı girdi => aynı paket (seed = tarih).
 */

export interface WidgetQuiz {
  question: string; // "borrow ne demek?"
  options: [string, string];
  answerIndex: 0 | 1;
}

export interface WidgetCard {
  wordId: string;
  headword: string;
  trPronunciation: string;
  meaningTr: string;
  exampleEn: string;
  isNew: boolean;
  quiz: WidgetQuiz | null;
}

export interface DailyPack {
  date: DayKey;
  newWordIds: string[];
  reviewWordIds: string[];
  sentenceId: string | null;
  dialogId: string | null;
  cards: WidgetCard[];
}

export interface DailyPackInput {
  date: DayKey;
  dailyNewWords: number;
  /** Henüz görülmemiş adaylar; seviye + odak kategorilerden, sıklık sırasıyla. */
  newCandidates: Word[];
  /** Zamanı gelmiş tekrarlar, due sırasıyla. */
  dueWords: Word[];
  /** Paket boşsa widget'ı doldurmak için son öğrenilenler. */
  recentWords: Word[];
  senses: Record<string, WordSense[]>;
  sentences: Sentence[];
  dialogs: Dialog[];
  /** Tamamlanmış diyaloglar tercih edilmez. */
  completedDialogIds: string[];
  /** Mini soru çeldiricileri için anlam havuzu. */
  distractorMeanings: string[];
  /** Odak kategoriler (en fazla 3) */
  focusCategoryIds?: string[];
}

export const MAX_REVIEWS_IN_PACK = 20;
export const MIN_CARDS = 8;
export const MAX_CARDS = 12;
const MAX_EXAMPLE_LEN = 70;

/** Odak kategoriler varsa onlardan dönüşümlü seçer, yoksa sıklık sırası. */
export function selectNewWords(candidates: Word[], count: number, focus: string[] = []): Word[] {
  const sorted = [...candidates].sort((a, b) => a.frequencyRank - b.frequencyRank || a.id.localeCompare(b.id));
  if (count <= 0) return [];
  if (focus.length === 0) return sorted.slice(0, count);
  const buckets = focus.map((cat) => sorted.filter((w) => w.categoryId === cat));
  const picked: Word[] = [];
  let i = 0;
  while (picked.length < count && buckets.some((b) => b.length > 0)) {
    const b = buckets[i % buckets.length];
    const w = b.shift();
    if (w) picked.push(w);
    i++;
  }
  // Odak kategoriler yetmezse genel sıklık listesinden tamamla.
  if (picked.length < count) {
    const ids = new Set(picked.map((w) => w.id));
    for (const w of sorted) {
      if (picked.length >= count) break;
      if (!ids.has(w.id)) picked.push(w);
    }
  }
  return picked;
}

export function shortExample(word: Word, senses: WordSense[] | undefined): string {
  const examples = (senses ?? []).map((s) => s.exampleEn).filter(Boolean);
  if (examples.length === 0) return '';
  const shortest = examples.reduce((a, b) => (b.length < a.length ? b : a));
  return shortest.length <= MAX_EXAMPLE_LEN ? shortest : `${shortest.slice(0, MAX_EXAMPLE_LEN - 1).trimEnd()}…`;
}

export function generateDailyPack(input: DailyPackInput): DailyPack {
  const rng = createRng(`pack:${input.date}`);
  const newWords = selectNewWords(input.newCandidates, input.dailyNewWords, input.focusCategoryIds);
  const newIds = new Set(newWords.map((w) => w.id));
  const reviewWords = input.dueWords.filter((w) => !newIds.has(w.id)).slice(0, MAX_REVIEWS_IN_PACK);

  // Günün cümlesi: bugünün kelimelerini içerenler öncelikli.
  const todayIds = new Set([...newWords, ...reviewWords].map((w) => w.id));
  const sortedSentences = [...input.sentences].sort((a, b) => a.id.localeCompare(b.id));
  const related = sortedSentences.filter((s) => s.wordIds.some((id) => todayIds.has(id)));
  const sentencePool = related.length > 0 ? related : sortedSentences;
  const sentence = sentencePool.length ? sentencePool[Math.floor(rng() * sentencePool.length)] : null;

  const sortedDialogs = [...input.dialogs].sort((a, b) => a.id.localeCompare(b.id));
  const fresh = sortedDialogs.filter((d) => !input.completedDialogIds.includes(d.id));
  const dialogPool = fresh.length > 0 ? fresh : sortedDialogs;
  const dialog = dialogPool.length ? dialogPool[Math.floor(rng() * dialogPool.length)] : null;

  const cards = buildCards(newWords, reviewWords, input, rng);

  return {
    date: input.date,
    newWordIds: newWords.map((w) => w.id),
    reviewWordIds: reviewWords.map((w) => w.id),
    sentenceId: sentence?.id ?? null,
    dialogId: dialog?.id ?? null,
    cards,
  };
}

function buildCards(newWords: Word[], reviewWords: Word[], input: DailyPackInput, rng: () => number): WidgetCard[] {
  // Yeni ve tekrar kelimelerini dönüşümlü karıştır; yeni kelimeler önce gelir.
  const mixed: { w: Word; isNew: boolean }[] = [];
  const reviewsShuffled = shuffle(reviewWords, rng);
  const maxLen = Math.max(newWords.length, reviewsShuffled.length);
  for (let i = 0; i < maxLen; i++) {
    if (newWords[i]) mixed.push({ w: newWords[i], isNew: true });
    if (reviewsShuffled[i]) mixed.push({ w: reviewsShuffled[i], isNew: false });
  }
  if (mixed.length < MIN_CARDS) {
    const seen = new Set(mixed.map((m) => m.w.id));
    for (const w of input.recentWords) {
      if (mixed.length >= MIN_CARDS) break;
      if (!seen.has(w.id)) {
        mixed.push({ w, isNew: false });
        seen.add(w.id);
      }
    }
  }
  if (mixed.length === 0) return [];
  // Hâlâ azsa döngüyle 8'e tamamla (aynı kart gün içinde tekrar görünebilir).
  const base = mixed.slice(0, MAX_CARDS);
  const target = Math.max(MIN_CARDS, base.length);
  const list: { w: Word; isNew: boolean }[] = [];
  for (let i = 0; i < target; i++) list.push(base[i % base.length]);

  return list.map(({ w, isNew }, i) => ({
    wordId: w.id,
    headword: w.headword,
    trPronunciation: w.trPronunciation,
    meaningTr: w.meaningTr,
    exampleEn: shortExample(w, input.senses[w.id]),
    isNew,
    // Her iki karttan biri mini soru taşır (widget "Mini sınav" varyantı ve bildirimler için).
    quiz: i % 2 === 1 ? buildQuiz(w, input.distractorMeanings, rng) : null,
  }));
}

export function buildQuiz(word: Word, meanings: string[], rng: () => number): WidgetQuiz | null {
  const distractors = meanings.filter((m) => m && m !== word.meaningTr);
  const [d] = sample(distractors, 1, rng);
  if (!d) return null;
  const answerIndex: 0 | 1 = rng() < 0.5 ? 0 : 1;
  const options: [string, string] = answerIndex === 0 ? [word.meaningTr, d] : [d, word.meaningTr];
  return { question: `${word.headword} ne demek?`, options, answerIndex };
}
