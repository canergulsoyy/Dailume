/**
 * npm run content:apply-enrich — data/enrich/*.psv dosyalarındaki zenginleştirme taslaklarını
 * words.csv'ye uygular. Yalnızca BOŞ alanlar doldurulur (elle yazılmış içerik korunur);
 * doldurulan satırlar pending -> draft olur. content:enrich (Claude API) ile aynı sonuca, API
 * çağrısı olmadan dosyadan ulaşmayı sağlar; dosyalar depoda kalır, tekrar üretilebilir.
 *
 * Satır biçimi (| ayraçlı, başlık yok, # yorum):
 *   id|ipa_us|ipa_uk|meaning_tr|meaning_en|example_en|example_tr|notes_tr
 */
import { parse } from 'csv-parse/sync';
import fs from 'node:fs';
import path from 'node:path';
import { DATA_DIR } from './load';
import { toCsv } from './review';
import { slugify } from './transform';

const WORDS = path.join(DATA_DIR, 'words.csv');
const ENRICH_DIR = path.join(DATA_DIR, 'enrich');
export const ENRICH_COLUMNS = ['ipa_us', 'ipa_uk', 'meaning_tr', 'meaning_en', 'example_en', 'example_tr', 'notes_tr'] as const;

export interface EnrichRecord {
  id: string;
  fields: Record<(typeof ENRICH_COLUMNS)[number], string>;
}

export function parsePsv(text: string): { records: EnrichRecord[]; errors: string[] } {
  const records: EnrichRecord[] = [];
  const errors: string[] = [];
  text.split(/\r?\n/).forEach((line, i) => {
    const l = line.trim();
    if (!l || l.startsWith('#')) return;
    const parts = l.split('|').map((p) => p.trim());
    if (parts.length < 7 || parts.length > 8) {
      errors.push(`satır ${i + 1}: ${parts.length} alan (7-8 bekleniyor)`);
      return;
    }
    const [id, ...rest] = parts;
    const fields = Object.fromEntries(ENRICH_COLUMNS.map((c, k) => [c, rest[k] ?? ''])) as EnrichRecord['fields'];
    records.push({ id, fields });
  });
  return { records, errors };
}

/** Satırlara uygular; yalnız boş alanları doldurur. */
export function applyRecords(rows: Record<string, string>[], records: EnrichRecord[]) {
  const byId = new Map(rows.map((r) => [(r.id && r.id.trim()) || slugify(r.headword), r]));
  let applied = 0;
  const unknown: string[] = [];
  for (const rec of records) {
    const row = byId.get(rec.id);
    if (!row) {
      unknown.push(rec.id);
      continue;
    }
    let changed = false;
    for (const c of ENRICH_COLUMNS) {
      if (!row[c]?.trim() && rec.fields[c]) {
        row[c] = rec.fields[c];
        changed = true;
      }
    }
    if (changed && row.status === 'pending') row.status = 'draft';
    if (changed) applied++;
  }
  return { applied, unknown };
}

function main() {
  const files = fs.existsSync(ENRICH_DIR) ? fs.readdirSync(ENRICH_DIR).filter((f) => f.endsWith('.psv')).sort() : [];
  const records: EnrichRecord[] = [];
  let bad = 0;
  for (const f of files) {
    const { records: r, errors } = parsePsv(fs.readFileSync(path.join(ENRICH_DIR, f), 'utf8'));
    for (const e of errors) console.error(`${f} ${e}`);
    bad += errors.length;
    records.push(...r);
  }
  const raw = fs.readFileSync(WORDS, 'utf8');
  const rows: Record<string, string>[] = parse(raw, { columns: true, skip_empty_lines: true, bom: true });
  const columns = Object.keys(rows[0]);
  const { applied, unknown } = applyRecords(rows, records);
  fs.writeFileSync(WORDS, toCsv(columns, rows));
  console.log(`${files.length} dosya, ${records.length} kayıt; ${applied} kelime dolduruldu.`);
  if (unknown.length) console.warn(`Bilinmeyen kimlik (${unknown.length}): ${unknown.slice(0, 30).join(', ')}`);
  if (bad) process.exitCode = 1;
}

if (require.main === module) main();
