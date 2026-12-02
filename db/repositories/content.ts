import { and, asc, eq, inArray, sql } from 'drizzle-orm';
import {
  BadgeDef,
  BadgeRule,
  Category,
  CefrLevel,
  Dialog,
  DialogLine,
  DialogQuestion,
  LEVELS,
  levelIndex,
  PartOfSpeech,
  Sentence,
  Word,
  WordSense,
} from '../../lib/core/types';
import {
  badgesDef,
  categories,
  contentMeta,
  dialogLines,
  dialogQuestions,
  dialogs,
  sentences,
  wordSenses,
  words,
} from '../content.schema';
import { ContentDb } from '../types';

/** İçerik okuma fonksiyonları. İçerik salt okunur olduğundan sonuçlar bellekte önbelleğe alınabilir. */

type WordRow = typeof words.$inferSelect;

export function toWord(r: WordRow): Word {
  return {
    id: r.id,
    headword: r.headword,
    pos: r.pos as PartOfSpeech,
    level: r.level as CefrLevel,
    categoryId: r.categoryId,
    frequencyRank: r.frequencyRank,
    ipaUs: r.ipaUs,
    ipaUk: r.ipaUk,
    trPronunciation: r.trPronunciation,
    meaningTr: r.meaningTr,
    meaningEn: r.meaningEn,
    notesTr: r.notesTr,
    audioUs: r.audioUs,
    audioUk: r.audioUk,
  };
}

const parseJson = <T>(v: string | null | undefined, fallback: T): T => {
  if (!v) return fallback;
  try {
    return JSON.parse(v) as T;
  } catch {
    return fallback;
  }
};

export function toSentence(r: typeof sentences.$inferSelect): Sentence {
  return {
    id: r.id,
    textEn: r.textEn,
    textTr: r.textTr,
    trPronunciation: r.trPronunciation,
    level: r.level as CefrLevel,
    audio: r.audio,
    wordIds: parseJson<string[]>(r.wordIds, []),
    altEn: parseJson<string[]>(r.altEn, []),
  };
}

export const levelsUpTo = (level: CefrLevel) => LEVELS.slice(0, levelIndex(level) + 1);

export function createContentRepository(db: ContentDb) {
  let allWordsCache: Word[] | null = null;
  let sensesCache: Record<string, WordSense[]> | null = null;

  const repo = {
    getVersion(): number {
      const row = db.select().from(contentMeta).get();
      return row?.version ?? 0;
    },

    getCategories(): Category[] {
      return db
        .select()
        .from(categories)
        .orderBy(asc(categories.order))
        .all()
        .map((c) => ({ ...c, levelMin: c.levelMin as CefrLevel }));
    },

    getCategory(id: string): Category | undefined {
      const c = db.select().from(categories).where(eq(categories.id, id)).get();
      return c ? { ...c, levelMin: c.levelMin as CefrLevel } : undefined;
    },

    /** Tüm kelimeler (MVP ~1.650 satır) bellekte tutulur: oyun çeldiricileri ve listeler için. */
    getAllWords(): Word[] {
      if (!allWordsCache) {
        allWordsCache = db.select().from(words).orderBy(asc(words.frequencyRank)).all().map(toWord);
      }
      return allWordsCache;
    },

    getWord(id: string): Word | undefined {
      return repo.getAllWords().find((w) => w.id === id);
    },

    getWordsByIds(ids: string[]): Word[] {
      if (ids.length === 0) return [];
      const map = new Map(repo.getAllWords().map((w) => [w.id, w]));
      return ids.map((id) => map.get(id)).filter((w): w is Word => !!w);
    },

    getWordsUpToLevel(level: CefrLevel): Word[] {
      const allowed = new Set(levelsUpTo(level));
      return repo.getAllWords().filter((w) => allowed.has(w.level));
    },

    getWordsByCategory(categoryId: string): Word[] {
      return repo.getAllWords().filter((w) => w.categoryId === categoryId);
    },

    getAllSenses(): Record<string, WordSense[]> {
      if (!sensesCache) {
        const rows = db.select().from(wordSenses).orderBy(asc(wordSenses.wordId), asc(wordSenses.order)).all();
        sensesCache = {};
        for (const r of rows) (sensesCache[r.wordId] ??= []).push(r);
      }
      return sensesCache;
    },

    getSenses(wordId: string): WordSense[] {
      return repo.getAllSenses()[wordId] ?? [];
    },

    getSentencesUpToLevel(level: CefrLevel): Sentence[] {
      return db
        .select()
        .from(sentences)
        .where(inArray(sentences.level, levelsUpTo(level)))
        .all()
        .map(toSentence);
    },

    getSentence(id: string): Sentence | undefined {
      const r = db.select().from(sentences).where(eq(sentences.id, id)).get();
      return r ? toSentence(r) : undefined;
    },

    getSentencesForWord(wordId: string): Sentence[] {
      return db
        .select()
        .from(sentences)
        .where(sql`EXISTS (SELECT 1 FROM json_each(${sentences.wordIds}) WHERE json_each.value = ${wordId})`)
        .all()
        .map(toSentence);
    },

    getDialogs(filter?: { level?: CefrLevel; categoryId?: string }): Dialog[] {
      const conds = [];
      if (filter?.level) conds.push(eq(dialogs.level, filter.level));
      if (filter?.categoryId) conds.push(eq(dialogs.categoryId, filter.categoryId));
      return db
        .select()
        .from(dialogs)
        .where(conds.length ? and(...conds) : undefined)
        .orderBy(asc(dialogs.id))
        .all()
        .map((d) => ({ ...d, level: d.level as CefrLevel }));
    },

    getDialog(id: string): Dialog | undefined {
      const d = db.select().from(dialogs).where(eq(dialogs.id, id)).get();
      return d ? { ...d, level: d.level as CefrLevel } : undefined;
    },

    getDialogLines(dialogId: string): DialogLine[] {
      return db.select().from(dialogLines).where(eq(dialogLines.dialogId, dialogId)).orderBy(asc(dialogLines.order)).all();
    },

    getDialogQuestions(dialogId: string): DialogQuestion[] {
      return db
        .select()
        .from(dialogQuestions)
        .where(eq(dialogQuestions.dialogId, dialogId))
        .orderBy(asc(dialogQuestions.order))
        .all()
        .map((q) => ({ ...q, options: parseJson<string[]>(q.options, []) }));
    },

    getBadgeDefs(): BadgeDef[] {
      return db
        .select()
        .from(badgesDef)
        .all()
        .map((b) => ({
          id: b.id,
          slug: b.slug,
          nameTr: b.nameTr,
          descriptionTr: b.descriptionTr,
          icon: b.icon,
          rule: parseJson<BadgeRule>(b.ruleJson, { type: 'words_learned', count: Number.MAX_SAFE_INTEGER }),
        }));
    },

    /** Kelime içinde geçen bir kelimeyi (diyalog satırından dokunma) bulur. */
    findWordByText(text: string): Word | undefined {
      const t = text.toLowerCase().replace(/[^a-z'-]/g, '');
      if (!t) return undefined;
      const all = repo.getAllWords();
      return (
        all.find((w) => w.headword.toLowerCase() === t) ??
        all.find((w) => {
          const h = w.headword.toLowerCase();
          return t === `${h}s` || t === `${h}es` || t === `${h}ed` || t === `${h}d` || t === `${h}ing`;
        })
      );
    },

    clearCache() {
      allWordsCache = null;
      sensesCache = null;
    },
  };
  return repo;
}

export type ContentRepository = ReturnType<typeof createContentRepository>;
