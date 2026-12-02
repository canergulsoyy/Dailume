/**
 * npm run content:review — PLAN 4.4 adım 3 (insan kontrolü).
 * Yerel inceleme aracı: http://127.0.0.1:4321 adresinde taslak kelime, cümle ve diyalogları listeler;
 * alanlar yerinde düzenlenir, "Onayla" ile status=approved yapılır. Değişiklikler doğrudan
 * data/words.csv, data/sentences.csv ve data/dialogs/*.yaml dosyalarına yazılır.
 * Yalnızca bu bilgisayardan erişilebilir (127.0.0.1); internete açılmaz.
 */
import { parse } from 'csv-parse/sync';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import YAML from 'yaml';
import { DATA_DIR, PIPELINE_DIR } from './load';
import { phraseToTrPronunciation, toTrPronunciation } from './tr-pronunciation';

const PORT = Number(process.env.REVIEW_PORT ?? 4321);
const WORDS = path.join(DATA_DIR, 'words.csv');
const SENTENCES = path.join(DATA_DIR, 'sentences.csv');
const DIALOGS = path.join(DATA_DIR, 'dialogs');

type Row = Record<string, string>;

export function readCsv(file: string): { columns: string[]; rows: Row[] } {
  const raw = fs.readFileSync(file, 'utf8');
  const rows: Row[] = parse(raw, { columns: true, skip_empty_lines: true, bom: true });
  const header = raw.replace(/^﻿/, '').split(/\r?\n/)[0];
  return { columns: parse(header)[0] as string[], rows };
}

export function toCsv(columns: string[], rows: Row[]): string {
  const esc = (v: string) => (/[",\n]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v);
  return [columns.join(','), ...rows.map((r) => columns.map((c) => esc(r[c] ?? '')).join(','))].join('\n') + '\n';
}

/** Satır anahtarı: words için id (boşsa headword|pos), sentences için id. */
export const wordKey = (r: Row) => (r.id?.trim() ? r.id : `${r.headword}|${r.pos}`);

export function updateRow(file: string, key: (r: Row) => string, target: string, patch: Row, allowed: string[]): boolean {
  const { columns, rows } = readCsv(file);
  const row = rows.find((r) => key(r) === target);
  if (!row) return false;
  for (const [k, v] of Object.entries(patch)) if (allowed.includes(k)) row[k] = String(v).trim();
  fs.writeFileSync(file, toCsv(columns, rows));
  return true;
}

function overrides(): Record<string, string> {
  return JSON.parse(fs.readFileSync(path.join(PIPELINE_DIR, 'overrides.json'), 'utf8'));
}

function previewPron(ipa: string, headword: string): string {
  if (!ipa) return '';
  try {
    return headword.includes(' ') ? phraseToTrPronunciation(ipa, headword, overrides()) : toTrPronunciation(ipa, headword, overrides());
  } catch (e) {
    return `⚠ ${(e as Error).message}`;
  }
}

function listDialogs() {
  return fs
    .readdirSync(DIALOGS)
    .filter((f) => /\.ya?ml$/.test(f))
    .sort()
    .map((file) => ({ file, ...(YAML.parse(fs.readFileSync(path.join(DIALOGS, file), 'utf8')) as Row & { lines: unknown[] }) }));
}

function setDialogStatus(file: string, status: string): boolean {
  const full = path.join(DIALOGS, path.basename(file));
  if (!fs.existsSync(full)) return false;
  const text = fs.readFileSync(full, 'utf8').replace(/^status:\s*\w+\s*$/m, `status: ${status}`);
  fs.writeFileSync(full, text);
  return true;
}

const WORD_FIELDS = ['ipa_us', 'ipa_uk', 'tr_pronunciation', 'meaning_tr', 'meaning_en', 'example_en', 'example_tr', 'notes_tr', 'status'];
const SENTENCE_FIELDS = ['text_en', 'text_tr', 'alt_en', 'status'];
const STATUSES = ['pending', 'draft', 'approved'];

async function body(req: http.IncomingMessage): Promise<Row> {
  let data = '';
  for await (const chunk of req) {
    data += chunk;
    if (data.length > 100_000) throw new Error('istek çok büyük');
  }
  return JSON.parse(data || '{}');
}

function send(res: http.ServerResponse, status: number, payload: unknown, type = 'application/json') {
  res.writeHead(status, { 'Content-Type': `${type}; charset=utf-8`, 'Cache-Control': 'no-store' });
  res.end(type === 'application/json' ? JSON.stringify(payload) : String(payload));
}

export function createServer() {
  return http.createServer(async (req, res) => {
    try {
      const url = new URL(req.url ?? '/', `http://127.0.0.1:${PORT}`);
      if (req.method === 'GET' && url.pathname === '/') return send(res, 200, PAGE, 'text/html');
      if (req.method === 'GET' && url.pathname === '/api/data') {
        const words = readCsv(WORDS).rows.map((r) => ({ ...r, key: wordKey(r), preview: previewPron(r.ipa_us, r.headword) }));
        const sentences = readCsv(SENTENCES).rows;
        return send(res, 200, { words, sentences, dialogs: listDialogs() });
      }
      if (req.method === 'GET' && url.pathname === '/api/preview') {
        return send(res, 200, { preview: previewPron(url.searchParams.get('ipa') ?? '', url.searchParams.get('headword') ?? '') });
      }
      if (req.method === 'POST' && url.pathname === '/api/word') {
        const b = await body(req);
        if (b.status && !STATUSES.includes(b.status)) return send(res, 400, { error: 'geçersiz durum' });
        const ok = updateRow(WORDS, wordKey, b.key, b, WORD_FIELDS);
        return send(res, ok ? 200 : 404, { ok });
      }
      if (req.method === 'POST' && url.pathname === '/api/sentence') {
        const b = await body(req);
        if (b.status && !STATUSES.includes(b.status)) return send(res, 400, { error: 'geçersiz durum' });
        const ok = updateRow(SENTENCES, (r) => r.id, b.id, b, SENTENCE_FIELDS);
        return send(res, ok ? 200 : 404, { ok });
      }
      if (req.method === 'POST' && url.pathname === '/api/dialog') {
        const b = await body(req);
        if (!['draft', 'approved'].includes(b.status)) return send(res, 400, { error: 'geçersiz durum' });
        return send(res, 200, { ok: setDialogStatus(b.file, b.status) });
      }
      send(res, 404, { error: 'bulunamadı' });
    } catch (e) {
      send(res, 500, { error: (e as Error).message });
    }
  });
}

const PAGE = `<!doctype html>
<html lang="tr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Dailume içerik incelemesi</title>
<style>
:root{color-scheme:light dark;--bg:#F6F7F9;--fg:#14171A;--muted:#4A535C;--card:#fff;--line:#DDE1E6;--acc:#0B63B6;--ok:#1B7A43;--warn:#8A5A00}
@media (prefers-color-scheme:dark){:root{--bg:#101214;--fg:#E9EAEC;--muted:#B5BBC2;--card:#1A1D21;--line:#343A41;--acc:#7CB8F2;--ok:#7DD3A0;--warn:#F3C76B}}
body{margin:0;font:15px/1.45 system-ui,sans-serif;background:var(--bg);color:var(--fg)}
header{position:sticky;top:0;background:var(--bg);border-bottom:1px solid var(--line);padding:12px 20px;display:flex;gap:12px;flex-wrap:wrap;align-items:center;z-index:2}
h1{font-size:18px;margin:0 12px 0 0} select,input,textarea,button{font:inherit;color:inherit}
select,input[type=search]{padding:6px 8px;border:1px solid var(--line);border-radius:8px;background:var(--card)}
main{padding:16px 20px;max-width:1100px;margin:auto} .stats{color:var(--muted)}
.card{background:var(--card);border:1px solid var(--line);border-radius:12px;padding:14px 16px;margin:0 0 12px}
.row{display:grid;grid-template-columns:140px 1fr;gap:6px 12px;align-items:start}
.row label{color:var(--muted);font-size:13px;padding-top:6px}
.row input,.row textarea{width:100%;box-sizing:border-box;padding:6px 8px;border:1px solid var(--line);border-radius:8px;background:transparent}
.head{display:flex;gap:10px;align-items:baseline;flex-wrap:wrap;margin-bottom:8px}
.hw{font-size:20px;font-weight:700} .pill{font-size:12px;padding:2px 8px;border-radius:99px;border:1px solid var(--line);color:var(--muted)}
.pill.approved{color:var(--ok);border-color:var(--ok)} .pill.pending{color:var(--warn);border-color:var(--warn)}
.pron{color:var(--acc);font-weight:600} .actions{display:flex;gap:8px;margin-top:10px}
button{padding:8px 14px;border-radius:8px;border:1px solid var(--line);background:var(--card);cursor:pointer;min-height:40px}
button.primary{background:var(--acc);color:#fff;border-color:var(--acc)} @media (prefers-color-scheme:dark){button.primary{color:#08243F}}
.saved{color:var(--ok);font-size:13px;align-self:center} .line{margin:4px 0} .line b{color:var(--acc)}
.tabs button[aria-pressed=true]{border-color:var(--acc);color:var(--acc)}
</style></head><body>
<header>
  <h1>Dailume · içerik incelemesi</h1>
  <div class="tabs"><button data-tab="words" aria-pressed="true">Kelimeler</button> <button data-tab="sentences">Cümleler</button> <button data-tab="dialogs">Diyaloglar</button></div>
  <select id="status" aria-label="Durum"><option value="draft">Taslak</option><option value="pending">Zenginleştirme bekleyen</option><option value="approved">Onaylı</option><option value="">Tümü</option></select>
  <select id="level" aria-label="Seviye"><option value="">Tüm seviyeler</option><option>preA1</option><option>A1</option><option>A2</option></select>
  <input id="q" type="search" placeholder="Ara…" aria-label="Ara">
  <span class="stats" id="stats"></span>
</header>
<main id="list" aria-live="polite"></main>
<script>
let data={words:[],sentences:[],dialogs:[]}, tab='words';
const $=s=>document.querySelector(s), esc=s=>String(s??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
async function load(){data=await (await fetch('/api/data')).json();render()}
const WF=[['ipa_us','IPA (ABD)'],['ipa_uk','IPA (İngiltere)'],['tr_pronunciation','Okunuş (elle; boşsa otomatik)'],['meaning_tr','Türkçe anlam (; ile en fazla 3)'],['meaning_en','İngilizce tanım'],['example_en','Örnek (EN)'],['example_tr','Örnek (TR)'],['notes_tr','Kullanım notu']];
function matches(o,fields){const q=$('#q').value.toLowerCase();return !q||fields.some(f=>String(o[f]??'').toLowerCase().includes(q))}
function render(){
  const st=$('#status').value, lv=$('#level').value; let html='', n=0;
  if(tab==='words'){
    const list=data.words.filter(w=>(!st||w.status===st)&&(!lv||w.level===lv)&&matches(w,['headword','meaning_tr']));
    n=list.length;
    html=list.slice(0,100).map(w=>'<section class="card" data-key="'+esc(w.key)+'"><div class="head"><span class="hw">'+esc(w.headword)+'</span><span class="pill">'+esc(w.pos)+' · '+esc(w.level)+' · '+esc(w.category)+'</span><span class="pill '+esc(w.status)+'">'+esc(w.status)+'</span><span class="pron" data-preview>'+esc(w.tr_pronunciation||w.preview)+'</span></div><div class="row">'+
      WF.map(([k,l])=>'<label for="'+esc(w.key+k)+'">'+l+'</label>'+(k.startsWith('example')||k==='notes_tr'?'<textarea rows="1" id="'+esc(w.key+k)+'" name="'+k+'">'+esc(w[k])+'</textarea>':'<input id="'+esc(w.key+k)+'" name="'+k+'" value="'+esc(w[k])+'">')).join('')+
      '</div><div class="actions"><button data-save>Kaydet</button><button class="primary" data-approve>Kaydet ve onayla</button><span class="saved" hidden>Kaydedildi</span></div></section>').join('');
  } else if(tab==='sentences'){
    const list=data.sentences.filter(s=>(!st||s.status===st)&&(!lv||s.level===lv)&&matches(s,['text_en','text_tr']));
    n=list.length;
    html=list.map(s=>'<section class="card" data-id="'+esc(s.id)+'"><div class="head"><span class="hw">'+esc(s.id)+'</span><span class="pill">'+esc(s.level)+'</span><span class="pill '+esc(s.status)+'">'+esc(s.status)+'</span></div><div class="row"><label>İngilizce</label><input name="text_en" value="'+esc(s.text_en)+'"><label>Türkçe</label><input name="text_tr" value="'+esc(s.text_tr)+'"><label>Alternatif sıralar (| ile)</label><input name="alt_en" value="'+esc(s.alt_en)+'"></div><div class="actions"><button data-save>Kaydet</button><button class="primary" data-approve>Kaydet ve onayla</button><span class="saved" hidden>Kaydedildi</span></div></section>').join('');
  } else {
    const list=data.dialogs.filter(d=>(!st||d.status===st)&&(!lv||d.level===lv)&&matches(d,['title_tr','scene']));
    n=list.length;
    html=list.map(d=>'<section class="card" data-file="'+esc(d.file)+'"><div class="head"><span class="hw">'+esc(d.title_tr)+'</span><span class="pill">'+esc(d.level)+' · '+esc(d.category)+'</span><span class="pill '+esc(d.status)+'">'+esc(d.status)+'</span></div><p class="stats">'+esc(d.scene)+' — düzenleme için: data/dialogs/'+esc(d.file)+'</p>'+
      (d.lines||[]).map(l=>'<div class="line"><b>'+esc(l.speaker)+':</b> '+esc(l.en)+' <span class="stats">— '+esc(l.tr)+'</span></div>').join('')+
      (d.questions||[]).map(q=>'<div class="line stats">❓ '+esc(q.prompt_tr)+' → '+esc(q.options[q.answer])+'</div>').join('')+
      '<div class="actions"><button class="primary" data-dlg="approved">Onayla</button><button data-dlg="draft">Taslağa al</button><span class="saved" hidden>Kaydedildi</span></div></section>').join('');
  }
  $('#list').innerHTML=html||'<p class="stats">Bu filtreye uyan kayıt yok.</p>';
  $('#stats').textContent=n+' kayıt'+(tab==='words'&&n>100?' (ilk 100 gösteriliyor)':'');
}
async function post(url,payload){const r=await fetch(url,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(payload)});if(!r.ok)throw new Error((await r.json()).error||r.status)}
document.addEventListener('click',async e=>{
  const b=e.target.closest('button'); if(!b)return;
  if(b.dataset.tab){tab=b.dataset.tab;document.querySelectorAll('[data-tab]').forEach(x=>x.setAttribute('aria-pressed',x===b));render();return}
  const card=b.closest('.card'); if(!card)return;
  try{
    if(b.dataset.dlg){await post('/api/dialog',{file:card.dataset.file,status:b.dataset.dlg});}
    else{const f={};card.querySelectorAll('input[name],textarea[name]').forEach(i=>f[i.name]=i.value);if(b.hasAttribute('data-approve'))f.status='approved';
      if(card.dataset.key)await post('/api/word',{key:card.dataset.key,...f});else await post('/api/sentence',{id:card.dataset.id,...f});}
    card.querySelector('.saved').hidden=false; setTimeout(load,400);
  }catch(err){alert('Kaydedilemedi: '+err.message)}
});
document.addEventListener('input',async e=>{
  if(e.target.name!=='ipa_us')return; const card=e.target.closest('.card'); const hw=card.querySelector('.hw').textContent;
  const r=await (await fetch('/api/preview?ipa='+encodeURIComponent(e.target.value)+'&headword='+encodeURIComponent(hw))).json();
  card.querySelector('[data-preview]').textContent=r.preview;
});
['#status','#level','#q'].forEach(s=>$(s).addEventListener('input',render));
load();
</script></body></html>`;

if (require.main === module) {
  createServer().listen(PORT, '127.0.0.1', () => {
    console.log(`İnceleme aracı: http://127.0.0.1:${PORT}  (durdurmak için Ctrl+C)`);
  });
}
