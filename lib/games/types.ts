import { Rng } from '../core/random';
import { Sentence, Word, WordSense } from '../core/types';

export type GameType = 'match' | 'gap' | 'listen' | 'complete' | 'quick';

export interface MatchQuestion {
  type: 'match';
  pairs: { wordId: string; en: string; tr: string }[];
}

export interface ChoiceQuestion {
  type: 'gap' | 'listen' | 'meaning';
  wordId: string;
  /** gap: '___' içeren cümle; listen: dinlenecek kelime; meaning: kelime */
  prompt: string;
  /** gap: cümlenin Türkçesi; listen: ses yolu; meaning: okunuş */
  hint: string;
  audio: string | null;
  options: string[];
  answerIndex: number;
}

export interface CompleteQuestion {
  type: 'complete';
  sentenceId: string;
  wordIds: string[];
  translationTr: string;
  /** Karıştırılmış bloklar (aynı kelime iki kez geçebilir; kimlik index'tir) */
  blocks: { key: string; text: string }[];
  /** Kabul edilen doğru diziler (metin olarak) */
  accepted: string[][];
}

export type Question = MatchQuestion | ChoiceQuestion | CompleteQuestion;

export interface GameContext {
  /** Öncelikli oyun kelimeleri (PLAN 5.7 sırası) */
  pool: Word[];
  /** Çeldirici kaynağı: tüm içerik kelimeleri */
  allWords: Word[];
  senses: Record<string, WordSense[]>;
  sentences: Sentence[];
}

/** Yeni oyun eklemek = bu arayüzü uygulayan tek dosya. */
export interface QuestionGenerator<Q extends Question = Question> {
  type: GameType;
  /** Oyunun anlamlı çalışması için en az kelime sayısı */
  minWords: number;
  generate(ctx: GameContext, count: number, rng: Rng): Q[];
}
