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

## Güncelleme (2026-12-02): insan onayı yerine otomatik kalite kapısı
Kullanıcı kararı: bekleyen kelimeler insan doldurması/onayı olmadan tamamlanır ve yayına alınır.
- 2.561 `pending` kelime `data/enrich/batch-NN.psv` dosyalarına (IPA US/UK, TR/EN anlam, örnek + çeviri, not)
  yapay zekâ ile yazıldı; `npm run content:apply-enrich` yalnız boş alanları doldurup `draft` yapar.
- `npm run content:autoapprove` insan incelemesinin yerini alan kapıdır: zorunlu alanlar, anlam sayısı/uzunluğu,
  IPA'nın okunuş çeviricisinden geçmesi, örneğin 2–16 kelime, büyük harfle başlayıp noktalama ile bitmesi,
  başlık kelimesini (çekimleri ve öbeklerde ilk/son kelimeyi) içermesi, çevirinin İngilizceyle aynı olmaması.
  Geçen taslaklar, cümleler ve diyaloglar `approved` olur; kalanlar `autoapprove-report.txt`'ye yazılır.
- `npm run content:check-enrich -- data/enrich/batch-NN.psv` bir PSV dosyasını uygulamadan önce aynı kapıdan geçirir.
- Sonuç: 2.770 kelime, 45 cümle, 40 diyalog onaylı; `content:build` artık gerçek yayın derlemesidir.
- Hakkında ekranı içeriğin yapay zekâyla üretildiğini ve otomatik denetlendiğini açıkça söyler.
  `content:review` aracı isteğe bağlı elle düzeltme için kalır.
