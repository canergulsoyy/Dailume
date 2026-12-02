/**
 * npm run content:build — PLAN 4.4 adım 6.
 * Yalnızca onaylı (approved) kayıtlardan assets/content/content.db üretir ve
 * content_meta.version değerini artırır. Geliştirme için: --include-drafts.
 *
 * Ayrıca uygulamanın kullandığı iki dosyayı üretir:
 * - assets/content/content-version.json (açılışta sürüm karşılaştırması)
 * - assets/audio/index.ts (paketlenen ses dosyaları için statik require haritası)
 */
import fs from 'node:fs';
import path from 'node:path';
import { writeContentDb } from './db-writer';
import { AUDIO_DIR, listAudioFiles, loadSources, PIPELINE_DIR, ROOT } from './load';
import { transform } from './transform';

const OUT_DIR = path.join(ROOT, 'assets', 'content');
const OUT_DB = path.join(OUT_DIR, 'content.db');
const VERSION_FILE = path.join(PIPELINE_DIR, 'content-version.json');

/** A1'e kadar olan sesler uygulamayla gelir; A2 ve üstü indirilebilir paket (PLAN 4.2). */
const BUNDLED_LEVELS = new Set(['preA1', 'A1']);

function main() {
  const includeDrafts = process.argv.includes('--include-drafts');
  const src = loadSources();
  if (src.issues.length) {
    console.error('Şema hataları var; önce `npm run content:validate` çalıştır.');
    for (const i of src.issues) console.error(`  ${i.file} [${i.row}] ${i.message}`);
    process.exit(1);
  }
  const audioFiles = listAudioFiles();
  const result = transform(src, { includeDrafts, audioFiles });
  if (result.issues.length) {
    for (const i of result.issues) console.error(`  ${i.file} [${i.row}] ${i.message}`);
    process.exit(1);
  }
  if (result.stats.words === 0) {
    console.error('Onaylı kelime yok. Taslaklarla derlemek için: npm run content:build:dev');
    process.exit(1);
  }

  const prev = fs.existsSync(VERSION_FILE) ? JSON.parse(fs.readFileSync(VERSION_FILE, 'utf8')).version : 0;
  const version = prev + 1;

  fs.mkdirSync(OUT_DIR, { recursive: true });
  if (fs.existsSync(OUT_DB)) fs.rmSync(OUT_DB);
  const { sqlite } = writeContentDb(OUT_DB, result, version);
  sqlite.pragma('journal_mode = DELETE');
  sqlite.exec('VACUUM');
  sqlite.close();

  fs.writeFileSync(VERSION_FILE, JSON.stringify({ version }, null, 2) + '\n');
  fs.writeFileSync(
    path.join(OUT_DIR, 'content-version.json'),
    JSON.stringify({ version, builtAt: new Date().toISOString(), includeDrafts }, null, 2) + '\n',
  );

  // Paketlenen sesler: yalnızca BUNDLED_LEVELS seviyesindeki kelime/cümle sesleri + tüm diyaloglar
  const levelOf = new Map<string, string>();
  for (const w of result.rows.words) {
    if (w.audioUs) levelOf.set(w.audioUs, w.level);
    if (w.audioUk) levelOf.set(w.audioUk, w.level);
  }
  for (const s of result.rows.sentences) if (s.audio) levelOf.set(s.audio, s.level);
  const bundled = [...audioFiles].filter((f) => {
    const lvl = levelOf.get(f);
    return f.startsWith('dialogs/') || (lvl !== undefined && BUNDLED_LEVELS.has(lvl));
  });
  const lines = bundled.sort().map((f) => `  '${f}': require('./${f}'),`);
  fs.mkdirSync(AUDIO_DIR, { recursive: true });
  fs.writeFileSync(
    path.join(AUDIO_DIR, 'index.ts'),
    `// Otomatik üretildi: npm run content:build. Elle düzenleme.\n` +
      `// Paketlenen ses dosyaları (Metro statik require gerektirir).\n` +
      `const AUDIO: Record<string, number> = {\n${lines.join('\n')}\n};\n\nexport default AUDIO;\n`,
  );

  console.log(`content.db v${version} üretildi${includeDrafts ? ' (TASLAKLAR DAHİL — yayın için kullanma)' : ''}`);
  console.log(
    `  ${result.stats.words} kelime, ${result.stats.senses} anlam, ${result.stats.sentences} cümle, ${result.stats.dialogs} diyalog, ${result.stats.categories} kategori`,
  );
  console.log(`  paketlenen ses: ${bundled.length} dosya`);
}

main();
