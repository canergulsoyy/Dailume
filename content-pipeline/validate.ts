/**
 * npm run content:validate — PLAN 4.4 adım 4.
 * Zod şemaları + çapraz kontroller: boş alan, kırık ses yolu, yinelenen ID, seviye tutarlılığı.
 * Taslaklar da doğrulanır (insan kontrolünden önce hataları görmek için).
 */
import { listAudioFiles, loadSources } from './load';
import { transform } from './transform';

export function runValidation(): number {
  const src = loadSources();
  const audioFiles = listAudioFiles();
  const result = transform(src, { includeDrafts: true, audioFiles });
  const issues = [...src.issues, ...result.issues];

  // Ses dosyası olup içerikte karşılığı olmayanlar (yetim dosyalar)
  const referenced = new Set<string>();
  for (const w of result.rows.words) [w.audioUs, w.audioUk].forEach((a) => a && referenced.add(a));
  for (const s of result.rows.sentences) if (s.audio) referenced.add(s.audio);
  for (const l of result.rows.dialogLines) if (l.audio) referenced.add(l.audio);
  for (const d of result.rows.dialogs) if (d.audio) referenced.add(d.audio);
  const orphans = [...audioFiles].filter((f) => !referenced.has(f));

  const drafts = {
    words: src.words.filter((w) => w.status === 'draft').length,
    sentences: src.sentences.filter((s) => s.status === 'draft').length,
    dialogs: src.dialogs.filter((d) => d.status === 'draft').length,
  };

  console.log('İçerik doğrulama');
  console.log(`  kategoriler: ${result.stats.categories}`);
  console.log(`  kelimeler:   ${result.stats.words} (taslak: ${drafts.words})`);
  console.log(`  cümleler:    ${result.stats.sentences} (taslak: ${drafts.sentences})`);
  console.log(`  diyaloglar:  ${result.stats.dialogs} (taslak: ${drafts.dialogs})`);
  console.log(`  sesli kelime: ${result.stats.withAudio}/${result.stats.words}`);
  if (src.pendingWords.length) {
    const byLevel = src.pendingWords.reduce<Record<string, number>>((a, r) => ((a[r.level] = (a[r.level] ?? 0) + 1), a), {});
    console.log(`  zenginleştirme bekleyen: ${src.pendingWords.length} (${Object.entries(byLevel).map(([k, v]) => `${k}: ${v}`).join(', ')}) -> npm run content:enrich`);
  }
  if (orphans.length) console.log(`  uyarı: ${orphans.length} ses dosyası içerikte kullanılmıyor`);

  if (issues.length) {
    console.error(`\n${issues.length} hata:`);
    for (const i of issues) console.error(`  ${i.file} [${i.row}] ${i.message}`);
    return 1;
  }
  console.log('\nTüm kontroller geçti.');
  return 0;
}

if (require.main === module) {
  process.exit(runValidation());
}
