# ADR 004 — İçerik üretim ve onay akışı

Tarih: 2026-12-02 · Durum: Kabul edildi

Durumlar: `pending` (iskelet: yalnız kelime/tür/seviye/kategori) → `draft` (IPA, anlam, örnek dolu; insan
kontrolü bekliyor) → `approved` (yayına girer).

1. `data/skeleton.txt` — A1/A2 kelime listesi kompakt biçimde (`SEVİYE|kategori|tür: kelimeler`); seviyeler elle,
   ticari listeler kopyalanmadan. `npm run content:skeleton` words.csv'ye `pending` satırlar ekler; aynı
   kelime+tür atlanır, farklı türde aynı kelimeye kimlik eki verilir (`light-adjective`).
2. `npm run content:enrich` boş alanları Claude API ile taslak olarak doldurur (yalnız boş alanlar; elle
   yazılanlar korunur) ve `draft` yapar.
3. `npm run content:review` yerel inceleme aracı (127.0.0.1): alan düzenleme, okunuş önizlemesi, onay.
4. `content:validate` bekleyenleri hata saymaz, sayısını raporlar; `content:build` yalnız `approved`,
   `content:build:dev` taslakları da alır. `pending` satırlar hiçbir derlemeye girmez.

Hakkında ekranı yalnızca içerikte GERÇEKTEN kullanılan dış kaynakları listeler (LICENSES.md ile eşleşir).
