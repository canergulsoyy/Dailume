/**
 * npm run content:enrich — PLAN 4.4 adım 2.
 * words.csv içinde eksik alanı olan satırları (Türkçe anlam, İngilizce tanım, örnek cümle ve
 * çevirisi, IPA) Claude API ile TASLAK olarak doldurur; doldurulan satırlar status=draft olur.
 * İnsan kontrolünden sonra (adım 3) status=approved yapılmalıdır.
 *
 * Kimlik bilgisi: ANTHROPIC_API_KEY veya `ant auth login` profili (SDK otomatik çözer).
 * Kullanım: npm run content:enrich -- [--dry-run] [--limit 50]
 */
import Anthropic from '@anthropic-ai/sdk';
import { betaZodOutputFormat } from '@anthropic-ai/sdk/helpers/beta/zod';
import { parse } from 'csv-parse/sync';
import fs from 'node:fs';
import path from 'node:path';
import { z } from 'zod';
import { DATA_DIR, ENRICH_FIELDS, isPendingWord } from './load';

const WORDS_FILE = path.join(DATA_DIR, 'words.csv');
const BATCH_SIZE = 20;
const FIELDS = ENRICH_FIELDS;

const EnrichedWord = z.object({
  headword: z.string(),
  ipa_us: z.string().describe('Amerikan İngilizcesi IPA, eğik çizgisiz, vurgu işaretli (ˈ ˌ), r için ɹ'),
  ipa_uk: z.string().describe('İngiliz İngilizcesi IPA, eğik çizgisiz'),
  meaning_tr: z.string().describe('En fazla 3 Türkçe anlam, noktalı virgülle ayrılmış, en sık anlam önce'),
  meaning_en: z.string().describe('Kısa, seviyeye uygun İngilizce tanım'),
  example_en: z.string().describe('Seviyeye uygun, 4-10 kelimelik, kelimeyi içeren doğal örnek cümle'),
  example_tr: z.string().describe('Örnek cümlenin doğal Türkçe çevirisi'),
  notes_tr: z.string().describe('Türk öğrenciler için sık hata veya kullanım notu; gerek yoksa boş dize'),
});
const EnrichedBatch = z.object({ words: z.array(EnrichedWord) });

const SYSTEM = `Türkçe konuşan yetişkinler için bir İngilizce kelime uygulamasına içerik taslağı hazırlıyorsun.
Her kelime için verilen sözcük türü ve CEFR seviyesine uygun alanları doldur.
- Anlamlar o sözcük türüne ait olmalı; en fazla 3 anlam ver.
- Örnek cümleler gündelik, kültürel olarak nötr ve seviyeye uygun olsun; kelimeyi (veya basit çekimini) içersin.
- IPA'yı sözlük standardında yaz; emin olmadığın telaffuzu uydurma, en yaygın biçimi seç.
- Türkçe metinler doğal ve doğru Türkçe olsun.
Bu çıktı bir taslaktır; yayından önce otomatik kalite kapısından (content:autoapprove) geçer.`;

type Row = Record<string, string>;

function toCsv(rows: Row[], columns: string[]): string {
  const esc = (v: string) => (/[",\n]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v);
  return [columns.join(','), ...rows.map((r) => columns.map((c) => esc(r[c] ?? '')).join(','))].join('\n') + '\n';
}

async function main() {
  const dryRun = process.argv.includes('--dry-run');
  const limitIdx = process.argv.indexOf('--limit');
  const limit = limitIdx > 0 ? Number(process.argv[limitIdx + 1]) : Infinity;

  const raw = fs.readFileSync(WORDS_FILE, 'utf8');
  const rows: Row[] = parse(raw, { columns: true, skip_empty_lines: true, bom: true });
  const columns = Object.keys(rows[0] ?? {});
  const missing = rows.filter(isPendingWord).slice(0, limit);

  console.log(`${rows.length} kelime, ${missing.length} tanesinde eksik alan var.`);
  if (missing.length === 0 || dryRun) return;

  const client = new Anthropic();
  for (let i = 0; i < missing.length; i += BATCH_SIZE) {
    const batch = missing.slice(i, i + BATCH_SIZE);
    const list = batch.map((r) => `- ${r.headword} (${r.pos}, ${r.level})`).join('\n');
    try {
      const response = await client.beta.messages.parse({
        model: 'claude-opus-5-5',
        max_tokens: 16000,
        // Güvenlik sınıflandırıcısı reddederse istek sunucu tarafında yedek modelde tekrar çalışır.
        betas: ['server-side-fallback-2026-07-01'],
        fallbacks: 'default',
        output_config: { effort: 'medium', format: betaZodOutputFormat(EnrichedBatch) },
        system: SYSTEM,
        messages: [{ role: 'user', content: `Şu kelimeler için alanları doldur:\n${list}` }],
      });
      if (response.stop_reason === 'refusal') {
        console.warn(`Grup ${i / BATCH_SIZE + 1} reddedildi (${response.stop_details?.category ?? 'bilinmiyor'}); atlandı.`);
        continue;
      }
      const out = response.parsed_output;
      if (!out) {
        console.warn(`Grup ${i / BATCH_SIZE + 1}: çıktı ayrıştırılamadı; atlandı.`);
        continue;
      }
      for (const w of out.words) {
        const row = batch.find((r) => r.headword.toLowerCase() === w.headword.toLowerCase());
        if (!row) continue;
        // Yalnızca boş alanlar doldurulur; elle yazılmış içerik korunur.
        for (const f of [...FIELDS, 'notes_tr'] as const) {
          if (!row[f]?.trim() && w[f]?.trim()) row[f] = w[f].trim();
        }
        row.status = 'draft';
      }
      console.log(`Grup ${i / BATCH_SIZE + 1}: ${out.words.length} kelime dolduruldu.`);
    } catch (e) {
      if (e instanceof Anthropic.RateLimitError) console.error('Hız sınırı aşıldı; daha sonra tekrar dene.');
      else if (e instanceof Anthropic.AuthenticationError) console.error('Kimlik doğrulanamadı: ANTHROPIC_API_KEY veya `ant auth login`.');
      else if (e instanceof Anthropic.APIError) console.error(`API hatası ${e.status}: ${e.message}`);
      else throw e;
      break;
    }
  }

  fs.writeFileSync(WORDS_FILE, toCsv(rows, columns));
  console.log('words.csv güncellendi. Taslakları gözden geçirip status=approved yap, sonra: npm run content:validate');
}

main();
