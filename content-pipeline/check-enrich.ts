/**
 * npm run content:check-enrich -- data/enrich/batch-01.psv
 * Bir zenginleştirme dosyasını words.csv'ye uygulamadan önce kalite kapısına karşı kontrol eder.
 */
import { parse } from 'csv-parse/sync';
import fs from 'node:fs';
import path from 'node:path';
import { parsePsv } from './apply-enrich';
import { checkWord } from './autoapprove';
import { DATA_DIR, PIPELINE_DIR } from './load';

const files = process.argv.slice(2);
const rows: Record<string, string>[] = parse(fs.readFileSync(path.join(DATA_DIR, 'words.csv'), 'utf8'), { columns: true, bom: true });
const byId = new Map(rows.map((r) => [r.id || r.headword, r]));
let total = 0;
let bad = 0;
const seen = new Set<string>();
for (const f of files) {
  const { records, errors } = parsePsv(fs.readFileSync(path.resolve(PIPELINE_DIR, f), 'utf8'));
  for (const e of errors) console.log(`${f} ${e}`);
  bad += errors.length;
  for (const r of records) {
    total++;
    if (seen.has(r.id)) console.log(`yinelenen: ${r.id}`);
    seen.add(r.id);
    const row = byId.get(r.id);
    if (!row) {
      console.log(`bilinmeyen kimlik: ${r.id}`);
      bad++;
      continue;
    }
    const c = checkWord({ ...row, ...Object.fromEntries(Object.entries(r.fields).filter(([, v]) => v)) });
    if (!c.ok) {
      bad++;
      console.log(`${r.id}: ${c.reasons.join('; ')}`);
    }
  }
}
console.log(`${total} kayıt, ${bad} sorun`);
