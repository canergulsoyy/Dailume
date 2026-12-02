// npm run assets:icons — uygulama ikonu, Android uyarlanabilir ikon katmanları ve açılış ekranı görselini
// SVG kaynaklarından üretir. Tasarım: "günün kelimesi" widget kartı (kalın satır = kelime,
// ince satır = anlam) + küçük bir güneş (Dailume: daily + illuminate). Metin yok; her boyutta okunur.
import { Resvg } from '@resvg/resvg-js';
import fs from 'node:fs';
import path from 'node:path';

const OUT = path.resolve('assets');
const BLUE_TOP = '#1C7AD1';
const BLUE_BOTTOM = '#0B4F93';
const SUN = '#FFC94D';

/** Ortak çizim: 1024'lük tuval üzerinde, ölçek ve ofset ile yerleşir. */
function mark({ scale = 1, cx = 512, cy = 512, card = '#FFFFFF', ink = '#0B4F93', soft = '#BFD8F2' } = {}) {
  const s = (v) => v * scale;
  const x = cx - s(330);
  const y = cy - s(250);
  return `
  <g>
    <rect x="${x}" y="${y}" width="${s(660)}" height="${s(500)}" rx="${s(96)}" fill="${card}"/>
    <rect x="${x + s(84)}" y="${y + s(150)}" width="${s(380)}" height="${s(78)}" rx="${s(39)}" fill="${ink}"/>
    <rect x="${x + s(84)}" y="${y + s(282)}" width="${s(300)}" height="${s(44)}" rx="${s(22)}" fill="${soft}"/>
    <rect x="${x + s(84)}" y="${y + s(358)}" width="${s(210)}" height="${s(44)}" rx="${s(22)}" fill="${soft}"/>
    <circle cx="${x + s(560)}" cy="${y + s(118)}" r="${s(58)}" fill="${SUN}"/>
  </g>`;
}

const gradient = `<defs><linearGradient id="bg" x1="0" y1="0" x2="0" y2="1">
  <stop offset="0" stop-color="${BLUE_TOP}"/><stop offset="1" stop-color="${BLUE_BOTTOM}"/></linearGradient></defs>`;

const svgs = {
  // iOS: kare, saydamlık yok (köşeleri sistem yuvarlar)
  'icon.png': [1024, `${gradient}<rect width="1024" height="1024" fill="url(#bg)"/>${mark({ scale: 1 })}`],
  // Android uyarlanabilir ikon: ön plan güvenli alanda (ortadaki %66), arka plan düz
  'android-icon-foreground.png': [512, `<g transform="scale(0.5)">${mark({ scale: 0.62 })}</g>`],
  'android-icon-background.png': [512, `${gradient}<rect width="512" height="512" fill="url(#bg)"/>`],
  'android-icon-monochrome.png': [432, `<g transform="scale(0.421875)">${mark({ scale: 0.62, card: '#000', ink: '#fff', soft: '#fff' }).replace(SUN, '#000')}</g>`],
  // Açılış ekranı: saydam zemin üzerinde işaret; arka plan rengi app.config'te
  'splash-icon.png': [1024, mark({ scale: 0.9 })],
  'favicon.png': [48, `${gradient}<rect width="1024" height="1024" fill="url(#bg)"/>${mark({ scale: 1 })}`],
};

for (const [file, [size, body]] of Object.entries(svgs)) {
  const viewBox = file === 'favicon.png' ? '0 0 1024 1024' : `0 0 ${size} ${size}`;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="${viewBox}">${body}</svg>`;
  const png = new Resvg(svg, { fitTo: { mode: 'width', value: size } }).render().asPng();
  fs.writeFileSync(path.join(OUT, file), png);
  console.log(`${file} (${size}x${size})`);
}
