import { parse } from 'csv-parse/sync';
import fs from 'node:fs';
import path from 'node:path';
import YAML from 'yaml';
import { z } from 'zod';
import {
  BadgeSourceSchema,
  CategorySchema,
  DialogSourceSchema,
  SenseSourceSchema,
  SentenceSourceSchema,
  WordSourceSchema,
} from './schemas';

export const PIPELINE_DIR = __dirname;
export const DATA_DIR = path.join(PIPELINE_DIR, 'data');
export const ROOT = path.resolve(PIPELINE_DIR, '..');
export const AUDIO_DIR = path.join(ROOT, 'assets', 'audio');

export interface Issue {
  file: string;
  row: number | string;
  message: string;
}

function readCsv(file: string): Record<string, string>[] {
  const full = path.join(DATA_DIR, file);
  if (!fs.existsSync(full)) return [];
  return parse(fs.readFileSync(full, 'utf8'), { columns: true, skip_empty_lines: true, trim: true, bom: true });
}

function validateRows<S extends z.ZodTypeAny>(file: string, rows: unknown[], schema: S, issues: Issue[]): z.infer<S>[] {
  const out: z.infer<S>[] = [];
  rows.forEach((row, i) => {
    const r = schema.safeParse(row);
    if (r.success) out.push(r.data);
    else
      for (const e of r.error.issues) {
        issues.push({ file, row: i + 2, message: `${e.path.join('.') || '(satır)'}: ${e.message}` });
      }
  });
  return out;
}

export const ENRICH_FIELDS = ['ipa_us', 'ipa_uk', 'meaning_tr', 'meaning_en', 'example_en', 'example_tr'] as const;

export function isPendingWord(r: Record<string, string>): boolean {
  return r.status === 'pending' || ENRICH_FIELDS.some((f) => !r[f]?.trim());
}

export function loadSources() {
  const issues: Issue[] = [];
  const categories = validateRows('categories.csv', readCsv('categories.csv'), CategorySchema, issues);
  // Zenginleştirme bekleyen satırlar (IPA/anlam/örnek boş, status=pending) hata değildir:
  // derlemeye girmez, doğrulamada sayılır; `npm run content:enrich` doldurur.
  const wordRows = readCsv('words.csv');
  const pendingWords = wordRows.filter(isPendingWord);
  const words = validateRows('words.csv', wordRows.filter((r) => !isPendingWord(r)), WordSourceSchema, issues);
  const senses = validateRows('senses.csv', readCsv('senses.csv'), SenseSourceSchema, issues);
  const sentences = validateRows('sentences.csv', readCsv('sentences.csv'), SentenceSourceSchema, issues);

  const dialogDir = path.join(DATA_DIR, 'dialogs');
  const dialogFiles = fs.existsSync(dialogDir) ? fs.readdirSync(dialogDir).filter((f) => /\.ya?ml$/.test(f)).sort() : [];
  const dialogs = dialogFiles.flatMap((f) =>
    validateRows(`dialogs/${f}`, [YAML.parse(fs.readFileSync(path.join(dialogDir, f), 'utf8'))], DialogSourceSchema, issues),
  );

  const badgesRaw = JSON.parse(fs.readFileSync(path.join(DATA_DIR, 'badges.json'), 'utf8'));
  const badges = validateRows('badges.json', badgesRaw, BadgeSourceSchema, issues);

  const overrides: Record<string, string> = JSON.parse(fs.readFileSync(path.join(PIPELINE_DIR, 'overrides.json'), 'utf8'));
  const functionWords: Record<string, string> = JSON.parse(
    fs.readFileSync(path.join(PIPELINE_DIR, 'function-words.json'), 'utf8'),
  );
  delete functionWords._comment;

  return { categories, words, pendingWords, senses, sentences, dialogs, badges, overrides, functionWords, issues };
}

export type Sources = ReturnType<typeof loadSources>;

/** assets/audio altında var olan dosyalar (göreli yol) */
export function listAudioFiles(): Set<string> {
  const out = new Set<string>();
  const walk = (dir: string) => {
    if (!fs.existsSync(dir)) return;
    for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, e.name);
      if (e.isDirectory()) walk(full);
      else if (/\.(m4a|mp3|aac)$/.test(e.name)) out.add(path.relative(AUDIO_DIR, full).split(path.sep).join('/'));
    }
  };
  walk(AUDIO_DIR);
  return out;
}
