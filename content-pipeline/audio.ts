/**
 * npm run content:audio — PLAN 4.2 / 4.4 adım 5.
 * Eksik ses dosyalarını nöral TTS ile üretir: kelimeler (ABD + İngiltere), cümleler, diyalog satırları.
 * Çıktı: assets/audio/... AAC/M4A 64 kbps mono (ffmpeg ile dönüştürülür).
 *
 * Sağlayıcı: Google Cloud Text-to-Speech (REST). Gerekli: GOOGLE_TTS_API_KEY ve PATH'te ffmpeg.
 * ÖNEMLİ: TTS sağlayıcısının çıktıyı ticari uygulamada saklama/dağıtma iznini kontrol et ve
 * content-pipeline/LICENSES.md'ye not et. Diyaloglar için plan profesyonel seslendirme önerir.
 *
 * Kullanım: npm run content:audio -- [--dry-run] [--only words|sentences|dialogs] [--limit 100]
 */
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { AUDIO_DIR, listAudioFiles, loadSources } from './load';
import { audioPath, transform } from './transform';

interface Job {
  file: string;
  text: string;
  accent: 'us' | 'uk';
}

const VOICES = {
  us: { languageCode: 'en-US', name: 'en-US-Neural2-F' },
  uk: { languageCode: 'en-GB', name: 'en-GB-Neural2-B' },
};

async function synthesize(text: string, accent: 'us' | 'uk', key: string): Promise<Buffer> {
  const res = await fetch(`https://texttospeech.googleapis.com/v1/text:synthesize?key=${encodeURIComponent(key)}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      input: { text },
      voice: VOICES[accent],
      audioConfig: { audioEncoding: 'MP3', speakingRate: 0.95, sampleRateHertz: 24000 },
    }),
  });
  if (!res.ok) throw new Error(`TTS ${res.status}: ${(await res.text()).slice(0, 200)}`);
  const json = (await res.json()) as { audioContent: string };
  return Buffer.from(json.audioContent, 'base64');
}

function toM4a(mp3: Buffer, outFile: string) {
  const tmp = path.join(os.tmpdir(), `dailume-${process.pid}-${Date.now()}.mp3`);
  fs.writeFileSync(tmp, mp3);
  fs.mkdirSync(path.dirname(outFile), { recursive: true });
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', tmp, '-ac', '1', '-c:a', 'aac', '-b:a', '64k', outFile]);
  fs.rmSync(tmp);
}

function collectJobs(only?: string): Job[] {
  const src = loadSources();
  const r = transform(src, { includeDrafts: true, audioFiles: new Set() });
  const have = listAudioFiles();
  const jobs: Job[] = [];
  if (!only || only === 'words') {
    for (const w of r.rows.words) {
      jobs.push({ file: audioPath.word(w.id, 'us'), text: w.headword, accent: 'us' });
      jobs.push({ file: audioPath.word(w.id, 'uk'), text: w.headword, accent: 'uk' });
    }
  }
  if (!only || only === 'sentences') {
    for (const s of r.rows.sentences) jobs.push({ file: audioPath.sentence(s.id), text: s.textEn, accent: 'us' });
  }
  if (!only || only === 'dialogs') {
    const speakers = new Map<string, string[]>();
    for (const l of r.rows.dialogLines) {
      const list = speakers.get(l.dialogId) ?? [];
      if (!list.includes(l.speaker)) list.push(l.speaker);
      speakers.set(l.dialogId, list);
      // Konuşmacılar farklı aksanla seslendirilir ki ayırt edilsin
      const accent = (speakers.get(l.dialogId)!.indexOf(l.speaker) % 2 === 0 ? 'us' : 'uk') as 'us' | 'uk';
      jobs.push({ file: audioPath.dialogLine(l.dialogId, l.order), text: l.textEn, accent });
    }
  }
  return jobs.filter((j) => !have.has(j.file));
}

async function main() {
  const dryRun = process.argv.includes('--dry-run');
  const onlyIdx = process.argv.indexOf('--only');
  const only = onlyIdx > 0 ? process.argv[onlyIdx + 1] : undefined;
  const limitIdx = process.argv.indexOf('--limit');
  const limit = limitIdx > 0 ? Number(process.argv[limitIdx + 1]) : Infinity;

  const jobs = collectJobs(only).slice(0, limit);
  console.log(`${jobs.length} eksik ses dosyası.`);
  if (dryRun || jobs.length === 0) return;

  const key = process.env.GOOGLE_TTS_API_KEY;
  if (!key) {
    console.error('GOOGLE_TTS_API_KEY tanımlı değil.');
    process.exit(1);
  }
  try {
    execFileSync('ffmpeg', ['-version'], { stdio: 'ignore' });
  } catch {
    console.error("ffmpeg bulunamadı (PATH'e ekle).");
    process.exit(1);
  }

  let done = 0;
  for (const j of jobs) {
    try {
      toM4a(await synthesize(j.text, j.accent, key), path.join(AUDIO_DIR, ...j.file.split('/')));
      done++;
      if (done % 25 === 0) console.log(`  ${done}/${jobs.length}`);
    } catch (e) {
      console.error(`${j.file}: ${(e as Error).message}`);
    }
  }
  console.log(`${done} dosya üretildi. Sonra: npm run content:validate && npm run content:build`);
}

main();
