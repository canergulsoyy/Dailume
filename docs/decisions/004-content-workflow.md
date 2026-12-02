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

## Güncelleme (2026-12-02): referans karşılaştırması
- Kullanıcının sağladığı Oxford 3000/5000 PDF'leri (© OUP) planın 4.1 kuralı gereği **içe aktarılmadı**;
  yalnızca kapsam analizi için kullanıldı. Referanstaki A1/A2 kelimelerin %73'ü zaten vardı; boşluklar
  (A1: 119, A2: 333) konu konu incelendi ve 469 kelime proje içi seçim, kategori ve seviye etiketleriyle
  eklendi. Uygunsuz/çift anlamlı (drug, gun, god) ve aşırı teknik kelimeler bilinçli olarak dışarıda bırakıldı.
- Yeni kategori: `cat-news-society` (Haberler ve toplum, A2).
- `cat-tech-phone` alt sınırı A1'e indi: phone/computer/email gibi kelimeler başlangıç seviyesidir
  (yeni `checkCategories` kontrolü bu tutarsızlığı yakaladı; iskelet artık seviye<kategori alt sınırı satırlarını reddeder).
