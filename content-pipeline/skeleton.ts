/**
 * npm run content:skeleton — data/skeleton.txt'teki A1/A2 iskeletini words.csv'ye
 * status=pending satırlar olarak ekler (IPA/anlam/örnek boş). Var olan kelime+tür çiftleri atlanır;
 * aynı kelime farklı türde zaten varsa kimliğe tür eki verilir (ör. "light-adjective").
 * Sonraki adım: npm run content:enrich (taslak doldurma) -> insan kontrolü -> approved.
 */
import { parse } from 'csv-parse/sync';
import fs from 'node:fs';
import path from 'node:path';
import { CefrLevel, LEVELS, levelIndex } from '../lib/core/types';
import { DATA_DIR } from './load';
import { POS } from './schemas';
import { slugify } from './transform';

const WORDS_FILE = path.join(DATA_DIR, 'words.csv');
const SKELETON_FILE = path.join(DATA_DIR, 'skeleton.txt');

export interface SkeletonEntry {
  headword: string;
  pos: string;
  level: string;
  category: string;
}

/** "A1|cat-x|noun: a, b, c" satırlarını çözer. */
export function parseSkeleton(text: string): { entries: SkeletonEntry[]; errors: string[] } {
  const entries: SkeletonEntry[] = [];
  const errors: string[] = [];
  text.split(/\r?\n/).forEach((line, i) => {
    const l = line.trim();
    if (!l || l.startsWith('#')) return;
    const m = l.match(/^([^|]+)\|([^|]+)\|([a-z]+):\s*(.+)$/);
    if (!m) {
      errors.push(`satır ${i + 1}: biçim hatalı`);
      return;
    }
    const [, level, category, pos, list] = m;
    if (!(LEVELS as string[]).includes(level)) errors.push(`satır ${i + 1}: bilinmeyen seviye ${level}`);
    if (!POS.safeParse(pos).success) errors.push(`satır ${i + 1}: bilinmeyen tür ${pos}`);
    for (const w of list.split(',').map((x) => x.trim()).filter(Boolean)) entries.push({ headword: w, pos, level, category });
  });
  return { entries, errors };
}

/** Mevcut satırlarla birleştirir: yeni satırları ve atlananları döndürür. */
export function mergeSkeleton(existing: { id?: string; headword: string; pos: string }[], entries: SkeletonEntry[]) {
  const pairs = new Set(existing.map((r) => `${r.headword.toLowerCase()}|${r.pos}`));
  const ids = new Set(existing.map((r) => (r.id && r.id.trim()) || slugify(r.headword)));
  const added: (SkeletonEntry & { id: string })[] = [];
  let skipped = 0;
  for (const e of entries) {
    const key = `${e.headword.toLowerCase()}|${e.pos}`;
    if (pairs.has(key)) {
      skipped++;
      continue;
    }
    let id = slugify(e.headword);
    if (ids.has(id)) id = `${id}-${e.pos}`;
    if (ids.has(id)) {
      skipped++;
      continue;
    }
    pairs.add(key);
    ids.add(id);
    added.push({ ...e, id });
  }
  return { added, skipped };
}

/** Kelime seviyesi kategorinin alt sınırından düşük olamaz; kategori var olmalı. */
export function checkCategories(entries: SkeletonEntry[], categories: Record<string, CefrLevel>): string[] {
  const errors: string[] = [];
  for (const e of entries) {
    const min = categories[e.category];
    if (!min) errors.push(`${e.headword}: bilinmeyen kategori ${e.category}`);
    else if (levelIndex(e.level as CefrLevel) < levelIndex(min)) errors.push(`${e.headword}: ${e.level} < ${e.category} alt sınırı ${min}`);
  }
  return errors;
}

function main() {
  const { entries, errors: parseErrors } = parseSkeleton(fs.readFileSync(SKELETON_FILE, 'utf8'));
  const cats = parse(fs.readFileSync(path.join(DATA_DIR, 'categories.csv'), 'utf8'), { columns: true, bom: true }) as Record<string, string>[];
  const errors = [...parseErrors, ...checkCategories(entries, Object.fromEntries(cats.map((c) => [c.id, c.level_min as CefrLevel])))];
  if (errors.length) {
    for (const e of errors) console.error(e);
    process.exit(1);
  }
  const raw = fs.readFileSync(WORDS_FILE, 'utf8');
  const rows: Record<string, string>[] = parse(raw, { columns: true, skip_empty_lines: true, bom: true });
  const columns = Object.keys(rows[0]);
  const { added, skipped } = mergeSkeleton(rows as { id?: string; headword: string; pos: string }[], entries);
  const esc = (v: string) => (/[",\n]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v);
  const lines = added.map((a) =>
    columns
      .map((c) => {
        const v = c === 'id' ? a.id : c === 'headword' ? a.headword : c === 'pos' ? a.pos : c === 'level' ? a.level : c === 'category' ? a.category : c === 'status' ? 'pending' : '';
        return esc(v);
      })
      .join(','),
  );
  if (lines.length) fs.appendFileSync(WORDS_FILE, (raw.endsWith('\n') ? '' : '\n') + lines.join('\n') + '\n');
  const byLevel = added.reduce<Record<string, number>>((acc, a) => ((acc[a.level] = (acc[a.level] ?? 0) + 1), acc), {});
  console.log(`${added.length} kelime eklendi (${Object.entries(byLevel).map(([k, v]) => `${k}: ${v}`).join(', ')}), ${skipped} tanesi zaten vardı.`);
}

if (require.main === module) main();
