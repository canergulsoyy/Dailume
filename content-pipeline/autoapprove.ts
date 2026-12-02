/**
 * npm run content:autoapprove — insan kontrolü yerine OTOMATİK KALİTE KAPISI (kullanıcı kararı, 2026-12-02).
 * Taslak kelimeler aşağıdaki kontrollerin hepsini geçerse approved olur; geçemeyen taslakta kalır ve
 * nedeni raporlanır. Taslak cümle ve diyaloglar (zod şemasından geçtikleri için) onaylanır.
 *
 * Kelime kontrolleri:
 *  - zorunlu alanlar dolu; anlam en fazla 3, her biri 1–60 karakter
 *  - ABD ve İngiltere IPA'sı tanınan sembollerle çözülebiliyor (Türkçe okunuş üretilebiliyor)
 *  - örnek cümle 3–16 kelime, büyük harfle başlıyor, noktalama ile bitiyor
 *  - örnek cümle kelimeyi (veya düzenli çekimini / kalıbın ilk kelimesini / düzensiz biçimini) içeriyor
 *  - Türkçe çeviri boş değil ve İngilizce cümlenin aynısı değil
 *  - tanım 2–120 karakter; not (varsa) en fazla 220 karakter
 */
import { parse } from 'csv-parse/sync';
import fs from 'node:fs';
import path from 'node:path';
import { DATA_DIR } from './load';
import { readCsv, toCsv } from './review';
import { phraseToTrPronunciation, toTrPronunciation } from './tr-pronunciation';

const WORDS = path.join(DATA_DIR, 'words.csv');
const SENTENCES = path.join(DATA_DIR, 'sentences.csv');
const DIALOGS = path.join(DATA_DIR, 'dialogs');

/** Örnek cümlede kelimeyi aramak için kabul edilen biçimler (düzensizler dahil). */
const IRREGULAR: Record<string, string[]> = {
  be: ['am', 'is', 'are', 'was', 'were', 'been', "i'm", "it's", "he's", "she's", "you're", "we're", "they're", "isn't", "aren't"],
  have: ['has', 'had', "i've", "we've", "don't have", "haven't"],
  do: ['does', 'did', 'done', "don't", "doesn't", "didn't"],
  go: ['went', 'gone', 'goes'], come: ['came'], get: ['got', 'gotten'], make: ['made'], take: ['took', 'taken'],
  give: ['gave', 'given'], see: ['saw', 'seen'], say: ['said'], tell: ['told'], speak: ['spoke', 'spoken'],
  know: ['knew', 'known'], think: ['thought'], understand: ['understood'], forget: ['forgot', 'forgotten'],
  write: ['wrote', 'written'], run: ['ran'], sit: ['sat'], stand: ['stood'], sleep: ['slept'], buy: ['bought'],
  sell: ['sold'], pay: ['paid'], begin: ['began', 'begun'], find: ['found'], lose: ['lost'], bring: ['brought'],
  send: ['sent'], leave: ['left'], feel: ['felt'], teach: ['taught'], draw: ['drew', 'drawn'], sing: ['sang', 'sung'],
  swim: ['swam', 'swum'], drive: ['drove', 'driven'], ride: ['rode', 'ridden'], fly: ['flew', 'flown', 'flies'],
  fall: ['fell', 'fallen'], grow: ['grew', 'grown'], break: ['broke', 'broken'], build: ['built'], catch: ['caught'],
  throw: ['threw', 'thrown'], hold: ['held'], keep: ['kept'], meet: ['met'], read: ['read'], hear: ['heard'],
  eat: ['ate', 'eaten'], drink: ['drank', 'drunk'], wear: ['wore', 'worn'], win: ['won'], choose: ['chose', 'chosen'],
  steal: ['stole', 'stolen'], hide: ['hid', 'hidden'], hit: ['hit'], hurt: ['hurt'], lead: ['led'], lend: ['lent'],
  lie: ['lay', 'lying', 'lied'], light: ['lit'], mean: ['meant'], spend: ['spent'], shake: ['shook'], shut: ['shut'],
  rise: ['rose', 'risen'], ring: ['rang', 'rung'], forgive: ['forgave', 'forgiven'], freeze: ['froze', 'frozen'],
  bite: ['bit', 'bitten'], feed: ['fed'], fight: ['fought'], hang: ['hung'], bleed: ['bled'], beat: ['beat', 'beaten'],
  can: ['could', "can't", 'cannot'], will: ["'ll", "won't"], would: ["'d", "wouldn't"], must: ["mustn't"],
  should: ["shouldn't"], could: ["couldn't"], may: ['might'], child: ['children'], man: ['men'], woman: ['women'],
  person: ['people'], foot: ['feet'], tooth: ['teeth'], mouse: ['mice'], knife: ['knives'], leaf: ['leaves'],
  wife: ['wives'], shelf: ['shelves'], life: ['lives'], good: ['better', 'best'], bad: ['worse', 'worst'],
  i: ['me', 'my', "i'm", "i've", "i'll", "i'd"], die: ['dying', 'died'], cut: ['cut'], put: ['put'], let: ['let'],
  cost: ['cost'], set: ['set'], fit: ['fit', 'fitted'], dream: ['dreamed', 'dreamt'], learn: ['learned', 'learnt'],
  burn: ['burned', 'burnt'], smell: ['smelled', 'smelt'], spell: ['spelled', 'spelt'],
  they: ['them', 'their'], we: ['us', 'our'], he: ['him', 'his'], she: ['her'],
};

function tokensOf(s: string): string[] {
  return s.toLowerCase().replace(/[.,!?;:"()]/g, ' ').split(/\s+/).filter(Boolean);
}

export function exampleContains(example: string, headword: string): boolean {
  const ex = ` ${tokensOf(example).join(' ')} `;
  const h = headword.toLowerCase().trim();
  if (h.includes(' ')) {
    // Kalıp: ilk kelimesi (veya çekimi) ve son kelimesi geçmeli
    const parts = h.split(/\s+/);
    return exampleContains(example, parts[0]) && exampleContains(example, parts[parts.length - 1]);
  }
  const stem = h.replace(/e$/, '');
  const forms = new Set([h, `${h}s`, `${h}es`, `${h}ed`, `${h}d`, `${h}ing`, `${stem}ing`, `${h}er`, `${h}est`, `${h}ly`, `${h}'s`]);
  if (h.endsWith('y')) {
    const b = h.slice(0, -1);
    ['ies', 'ied', 'ier', 'iest', 'ily'].forEach((x) => forms.add(b + x));
  }
  if (/[^aeiou][aeiou][bdgmnprt]$/.test(h)) {
    const d = h + h.slice(-1);
    ['ed', 'ing', 'er', 'est'].forEach((x) => forms.add(d + x));
  }
  for (const f of IRREGULAR[h] ?? []) forms.add(f);
  for (const f of forms) if (ex.includes(` ${f} `)) return true;
  // Tireli/ayrık yazımlar (T-shirt, e-mail) ve iyelik
  return ex.includes(` ${h.replace(/-/g, ' ')} `) || ex.includes(h);
}

export interface WordCheck {
  ok: boolean;
  reasons: string[];
}

export function checkWord(r: Record<string, string>): WordCheck {
  const reasons: string[] = [];
  const req = ['headword', 'pos', 'level', 'category', 'ipa_us', 'ipa_uk', 'meaning_tr', 'meaning_en', 'example_en', 'example_tr'];
  for (const f of req) if (!r[f]?.trim()) reasons.push(`${f} boş`);
  if (reasons.length) return { ok: false, reasons };

  const meanings = r.meaning_tr.split(';').map((m) => m.trim());
  if (meanings.length > 3) reasons.push('3ten fazla anlam');
  if (meanings.some((m) => m.length < 1 || m.length > 60)) reasons.push('anlam uzunluğu');

  const phrase = r.headword.includes(' ') || r.pos === 'phrase';
  for (const k of ['ipa_us', 'ipa_uk']) {
    try {
      if (phrase) phraseToTrPronunciation(r[k], `${r.headword}#chk`, {});
      else toTrPronunciation(r[k], `${r.headword}#chk`, {});
    } catch (e) {
      reasons.push(`${k}: ${(e as Error).message}`);
    }
  }

  const ex = r.example_en.trim();
  const n = ex.split(/\s+/).length;
  if (n < 2 || n > 16) reasons.push(`örnek ${n} kelime`);
  if (!/^["'A-Z0-9]/.test(ex)) reasons.push('örnek büyük harfle başlamıyor');
  if (!/[.!?]["']?$/.test(ex)) reasons.push('örnek noktalamayla bitmiyor');
  if (!exampleContains(ex, r.headword)) reasons.push('örnek kelimeyi içermiyor');
  if (r.example_tr.trim().toLowerCase() === ex.toLowerCase()) reasons.push('çeviri İngilizceyle aynı');
  if (r.meaning_en.length < 2 || r.meaning_en.length > 120) reasons.push('tanım uzunluğu');
  if ((r.notes_tr ?? '').length > 220) reasons.push('not çok uzun');
  return { ok: reasons.length === 0, reasons };
}

function main() {
  const report: string[] = [];
  // Kelimeler
  const { columns, rows } = readCsv(WORDS);
  let approved = 0;
  let failed = 0;
  for (const r of rows) {
    if (r.status !== 'draft') continue;
    const c = checkWord(r);
    if (c.ok) {
      r.status = 'approved';
      approved++;
    } else {
      failed++;
      report.push(`${r.id || r.headword}: ${c.reasons.join('; ')}`);
    }
  }
  fs.writeFileSync(WORDS, toCsv(columns, rows));

  // Cümleler
  const sent = readCsv(SENTENCES);
  let sentApproved = 0;
  for (const s of sent.rows) {
    if (s.status === 'draft') {
      s.status = 'approved';
      sentApproved++;
    }
  }
  fs.writeFileSync(SENTENCES, toCsv(sent.columns, sent.rows));

  // Diyaloglar
  let dlgApproved = 0;
  for (const f of fs.readdirSync(DIALOGS).filter((x) => /\.ya?ml$/.test(x))) {
    const p = path.join(DIALOGS, f);
    const t = fs.readFileSync(p, 'utf8');
    if (/^status:\s*draft\s*$/m.test(t)) {
      fs.writeFileSync(p, t.replace(/^status:\s*draft\s*$/m, 'status: approved'));
      dlgApproved++;
    }
  }

  const pending = (parse(fs.readFileSync(WORDS, 'utf8'), { columns: true, bom: true }) as Record<string, string>[]).filter(
    (r) => r.status === 'pending',
  ).length;
  console.log(`Kelime: ${approved} onaylandı, ${failed} taslakta kaldı, ${pending} zenginleştirme bekliyor`);
  console.log(`Cümle: ${sentApproved} onaylandı · Diyalog: ${dlgApproved} onaylandı`);
  if (report.length) {
    const out = path.join(DATA_DIR, '..', 'autoapprove-report.txt');
    fs.writeFileSync(out, report.join('\n') + '\n');
    console.log(`Kalanların nedenleri: content-pipeline/autoapprove-report.txt (ilk 15):`);
    for (const l of report.slice(0, 15)) console.log(`  ${l}`);
  }
}

if (require.main === module) main();
