# İngilizce Kelime Widget Uygulaması — Geliştirme Planı

Dec 1, 2026 · @Caner

## 1. Ürün vizyonu ve kapsam

Uygulama, Türkçe konuşan bir kullanıcının İngilizceyi gün boyunca kısa anlarda **görmesini, duymasını, hatırlamasını ve kullanmasını** sağlar. Birincil kanal uygulamanın kendisi değil, **ana ekran widget'ı ve bildirimlerdir**; uygulama derinleşme (ses, detay, oyun) alanıdır.

Tasarım ilkeleri:

- **Açılmayı bekleme:** Her gün widget'a ve bildirimlere küçük, önceden hazırlanmış içerik gönder.
- **10 saniye kuralı:** Widget veya bildirimden gelen her etkileşim 10 saniyede bitebilmeli.
- **Önce anlam, sonra ezber:** Her kelime örnek cümle, Türkçe okunuş ve ses ile birlikte gelir.
- **Çevrimdışı öncelikli:** Tüm içerik cihazda durur; internet yalnızca güncelleme için gerekir.
- **Az ama düzenli:** Günlük hedef küçük (varsayılan 5 yeni kelime + tekrarlar), seri (streak) motivasyonu yüksek.

### 1.1 Altı aşamalı öğrenme döngüsü

Her kelime bu döngüden geçer; her aşamanın bir ekranı ve kaydedilen bir veri olayı vardır.

| Aşama | Kullanıcı ne yapar | Nerede | Kaydedilen olay |
| --- | --- | --- | --- |
| 1. Karşılaş (Discover) | Yeni kelime veya cümleyi görür | Widget, bildirim, Bugün ekranı | `word_seen` |
| 2. Anla (Understand) | Türkçe anlam, okunuş, IPA, örnek cümleleri inceler | Kelime kartı | `word_opened` |
| 3. Dinle (Listen) | Telaffuzu ve diyaloğu dinler | Kelime kartı, Diyaloglar | `audio_played` |
| 4. Hatırla (Recall) | İpucu olmadan anlamı veya kelimeyi hatırlar | Tekrar oturumu, widget mini sınavı | `recall_answered` (Tekrar/Zor/İyi/Kolay) |
| 5. Kullan (Practice) | Eşleştirme, boşluk doldurma, dinle-bul, cümle tamamlama oynar | Oyunlar | `game_answered` |
| 6. Tekrarla (Repeat) | Unutma ihtimaline göre planlanan zamanda kelimeyi yeniden görür | Tekrar kuyruğu, widget, bildirim | SRS `due` tarihi güncellenir |

Tekrarla aşaması döngüyü kapatır: zamanı gelen kelime yeniden widget'a ve bildirime girer, yani yeniden Karşılaş aşamasına döner.

&#91;embedded content: öğrenme döngüsü · 6 aşama\]

Üst sıra uygulama dışında da gerçekleşebilir (widget, bildirim); alt sıra aktif çalışmadır ve SRS'i besler.

### 1.2 Hedef kullanıcı

İlk sürüm yalnızca Türkçe konuşan yetişkinlere hitap eder; arayüz dili Türkçedir.

| Persona | Durum | Ne ister |
| --- | --- | --- |
| Çalışan profesyonel (25–40) | Okulda İngilizce gördü, konuşamıyor | Günde 5–10 dakika, iş ve seyahat İngilizcesi |
| Üniversite öğrencisi (18–24) | YDS/IELTS veya Erasmus hazırlığı | Kelime hacmi, seviye takibi, oyunlar |
| Sıfırdan başlayan (30+) | Neredeyse hiç İngilizce bilmiyor | Türkçe okunuş, yavaş ses, basit günlük cümleler |

### 1.3 Seviye yapısı (CEFR)

İçerik Avrupa Konseyi'nin CEFR seviyelerine göre etiketlenir. Kelime sayıları planlama için yaklaşık hedeflerdir.

| Seviye | Sürüm | Yaklaşık hedef kelime | İçerik odağı |
| --- | --- | --- | --- |
| Pre-A1 | v1 | 150 | Selamlaşma, sayılar, renkler, temel nesneler |
| A1 | v1 | 500 | Aile, yemek, ev, zaman, basit fiiller |
| A2 | v1 | 1.000 | Alışveriş, ulaşım, sağlık, geçmiş zaman |
| B1 | v1.1 | 2.000 | İş, seyahat, görüş bildirme, phrasal verb'ler |
| B2 | v2 | 3.500 | Soyut konular, deyimler, toplantı dili |
| C1–C2 | v3 | 5.000+ | Akademik ve ileri düzey ifadeler |

Onboarding'de kullanıcı seviyesini seçer veya 15 soruluk kısa bir yerleştirme testi çözer. Seviye daha sonra ayarlardan değiştirilebilir.

### 1.4 MVP kapsamı

İlk yayına girenler:

- Onboarding: hedef, seviye, günlük kelime sayısı, bildirim saatleri
- Bugün ekranı: günün kelimeleri, günün cümlesi, günün diyaloğu, hızlı alıştırma
- Detaylı kelime kartı: anlam, Türkçe okunuş, IPA, ABD/İngiltere sesi, örnek cümleler
- Sesli günlük diyalog kartları (Pre-A1–A2, en az 40 diyalog)
- SRS tabanlı tekrar ve hatırlama oturumu
- 4 oyun: Eşleştirme, Boşluk doldurma, Dinle-bul, Cümle tamamlama
- Kategoriler ve kategori bazlı ilerleme
- Ana ekran widget'ı (iOS + Android) ve yerel bildirimler
- İlerleme, seri, rozetler
- Tema: açık/koyu/sistem, vurgu rengi, yazı boyutu

İlk yayına girmeyenler (v2+): hesap ve bulut senkronizasyonu, konuşma (mikrofon) pratiği ve telaffuz puanlama, sosyal özellikler, abonelik, B2 üstü içerik, iOS Live Activities.

## 2. Teknoloji yığını ve mimari

Uygulama Expo SDK 58 üzerinde, TypeScript ile, **development build** olarak geliştirilir; Expo Go kullanılmaz çünkü `expo-widgets` Expo Go'da çalışmaz. Tüm içerik cihazdaki SQLite veritabanında durur, widget ve bildirimler bu veritabanından üretilen küçük "kart paketleri" ile beslenir.

### 2.1 Paketler

| Katman | Seçim | Neden |
| --- | --- | --- |
| Çatı | Expo SDK 58, New Architecture, TypeScript (strict) | Güncel kararlı sürüm; widget desteği bu sürümde dokümante |
| Derleme | EAS Build (development, preview, production profilleri) | Widget ve native modüller için dev build şart |
| Navigasyon | `expo-router` (dosya tabanlı, tab + stack) | Derin bağlantı (deep link) ile widget/bildirimden ekrana yönlendirme kolay |
| Veritabanı | `expo-sqlite` + `drizzle-orm` | Çevrimdışı, ilişkisel, migration desteği |
| Ayarlar / küçük KV | `react-native-mmkv` | Hızlı, senkron okuma (tema, onboarding durumu) |
| Durum yönetimi | `zustand` | Oturum ve oyun durumu için hafif store |
| Ses | `expo-audio` (+ yedek olarak `expo-speech`) | Önceden kaydedilmiş MP3/AAC dosyaları; hız ayarı |
| Bildirim | `expo-notifications` | Yerel zamanlanmış bildirimler, eylem butonları (kategori) |
| Widget | `expo-widgets` + `@expo/ui` | iOS (SwiftUI) ve Android (Jetpack Compose, `enableAndroid`) widget'ları |
| Arka plan | `expo-background-task` | Android widget'ını ve bildirim kuyruğunu periyodik tazeleme |
| Animasyon / jest | `react-native-reanimated`, `react-native-gesture-handler`, `expo-haptics` | Kart çevirme, sürükle-eşleştir, dokunsal geri bildirim |
| SRS algoritması | `ts-fsrs` (FSRS) | Modern aralıklı tekrar; daha basit alternatif SM-2 |
| Doğrulama | `zod` | İçerik JSON'larının ve ayarların şema kontrolü |
| Hata / analitik | Sentry (`@sentry/react-native`), PostHog | Çökme takibi, öğrenme hunisi analizi |
| Test | Jest + React Native Testing Library, Maestro (E2E) | Birim, bileşen ve uçtan uca akış testleri |

Backend v1'de yoktur. v2'de hesap ve senkronizasyon için Supabase (Postgres + Auth) önerilir; yerel şema baştan buna uygun (UUID kimlikler, `updated_at` alanları) kurulur.

### 2.2 Widget mimarisi: iki ayrı dünya

Widget'lar uygulamanın React runtime'ından ayrı, izole bir runtime'da çalışır. `'widget'` direktifiyle işaretlenen bileşen için kurallar:

- Yalnızca `@expo/ui` bileşenleri: iOS'ta `@expo/ui/swift-ui`, Android'de `@expo/ui/jetpack-compose`. `View`, `Text` gibi React Native bileşenleri kullanılamaz.
- Hook, state, context, async iş ve import yok; fonksiyon saf ve senkron olmalı.
- Fonksiyon dışında tanımlı hiçbir değere (modül sabitleri dahil) erişemez; her şey props ile gelir.
- Görseller `widgetsDirectory` içine yazılıp yol ile referans verilir.
- iOS 17+ için kök görünümde `containerBackground` modifier'ı `'widget'` yerleşimiyle verilmelidir.

Veri akışı:

1. Uygulama her gün (açılışta ve arka plan görevinde) **günlük paketi** üretir: 8–12 kısa kart (kelime, okunuş, anlam, örnek cümle, mini soru).
2. `createWidget('DailyWord', Component, initialProps)` ile oluşturulan widget nesnesine veri gönderilir.
3. **iOS:** `updateTimeline(entries)` ile kartlar gün içine yayılır (ör. 08:00–22:00 arası her 90 dakikada bir kart). Uygulama açılmasa da widget kendiliğinden değişir.
4. **Android:** Zaman çizelgesi desteklenmez; `updateSnapshot(props)` kullanılır. Kart rotasyonu uygulama açılışında, bildirim etkileşiminde ve `expo-background-task` ile (en sık \~15 dk, sistem belirler) yapılır.
5. **Etkileşim (iOS 17+):** Widget içindeki `Button` `onPress` ile yeni props döndürebilir; böylece "Anlamı göster" veya mini sorunun cevabı uygulama açılmadan çalışır. `addUserInteractionListener` yalnızca uygulama süreci canlıyken tetiklenir; ilerlemeyi kaydetmek için değil, durum senkronu için kullanılır.
6. Widget'a dokunmak uygulamayı açar. Standart widget'lar için belirli bir ekrana derin bağlantı Expo dokümanında tanımlı değil; Faz 4'te bir prototiple doğrulanmalı (bkz. Riskler).

Widget, ses çalmaz ve oyun barındırmaz; bunlar uygulama içinde açılır.

&#91;embedded content: mimari · uygulama, widget runtime, bildirimler\]

Widget ve bildirim yalnızca okur; kullanıcının cevapları uygulama açılınca `review_log`'a işlenir ve ertesi günün paketini değiştirir.

### 2.3 Uygulama katmanları

- **UI katmanı:** `app/` altındaki ekranlar ve `components/`.
- **Özellik katmanı (`features/`):** her özellik kendi hook, store ve servisleriyle (ör. `features/review`, `features/games`).
- **Domain katmanı (`lib/`):** SRS motoru, günlük paket üreticisi, bildirim planlayıcı, rozet motoru. Saf TypeScript, UI'dan bağımsız ve birim testli.
- **Veri katmanı (`db/`):** Drizzle şeması, migration'lar, repository fonksiyonları.
- **Native köprüler (`widgets/`, `notifications/`):** widget bileşenleri ve senkronizasyon, bildirim kategorileri ve zamanlama.

## 3. Klasör yapısı ve veri modeli

Proje, içerik (salt okunur, uygulamayla gelir) ile kullanıcı verisini (okunur-yazılır) iki ayrı veritabanı dosyasında tutar. Böylece içerik güncellemesi kullanıcının ilerlemesine dokunmaz.

### 3.1 Klasör yapısı

```text
english-widget-app/
├── app/                         # expo-router ekranları
│   ├── _layout.tsx              # tema, font, DB hazırlığı, bildirim dinleyicileri
│   ├── onboarding/              # hedef, seviye, test, bildirim izni
│   ├── (tabs)/
│   │   ├── index.tsx            # Bugün
│   │   ├── learn.tsx            # Kategoriler
│   │   ├── practice.tsx         # Oyunlar + Tekrar
│   │   ├── dialogs.tsx          # Diyaloglar
│   │   └── profile.tsx          # İlerleme, rozetler, ayarlar
│   ├── word/[id].tsx            # Detaylı kelime kartı
│   ├── dialog/[id].tsx          # Diyalog oynatıcı
│   ├── category/[id].tsx
│   ├── review/session.tsx       # Hatırla (SRS) oturumu
│   ├── game/[type].tsx          # match | gap | listen | complete
│   └── settings/                # tema, bildirim, widget, ses
├── components/                  # ortak UI (Card, AudioButton, ProgressRing...)
├── features/                    # özellik modülleri (hook + store + servis)
│   ├── today/ review/ games/ dialogs/ progress/ badges/ settings/
├── lib/
│   ├── srs/                     # ts-fsrs sarmalayıcı
│   ├── daily-pack/              # günlük paket üretici
│   ├── scheduler/               # bildirim planlayıcı
│   ├── badges/                  # rozet kural motoru
│   ├── audio/                   # ses oynatıcı servis
│   └── theme/                   # token'lar, açık/koyu, vurgu renkleri
├── db/
│   ├── content.schema.ts        # içerik tabloları (drizzle)
│   ├── user.schema.ts           # kullanıcı tabloları
│   ├── migrations/
│   └── repositories/
├── widgets/
│   ├── DailyWordWidget.tsx      # 'widget' direktifli bileşen
│   └── sync.ts                  # paket -> updateTimeline / updateSnapshot
├── notifications/
│   ├── categories.ts            # eylem butonlu bildirim kategorileri
│   └── schedule.ts
├── assets/
│   ├── content/content.db       # önceden derlenmiş içerik veritabanı
│   └── audio/                   # words/, sentences/, dialogs/
├── content-pipeline/            # Node scriptleri: CSV -> doğrulama -> content.db + ses
├── tests/  e2e/ (Maestro)
├── CLAUDE.md
└── app.config.ts
```

### 3.2 İçerik tabloları (content.db, salt okunur)

```ts
// db/content.schema.ts (özet)
categories   { id, slug, name_tr, icon, color, order, level_min }
words        { id, headword, pos, level, category_id, frequency_rank,
               ipa_us, ipa_uk, tr_pronunciation,   // "kənˈvɝːs" -> "kın-VÖRS"
               meaning_tr, meaning_en, notes_tr,
               audio_us, audio_uk }
word_senses  { id, word_id, meaning_tr, example_en, example_tr, order }
sentences    { id, text_en, text_tr, tr_pronunciation, level, audio, word_ids }
dialogs      { id, title_tr, scene, level, category_id, duration_sec, audio }
dialog_lines { id, dialog_id, order, speaker, text_en, text_tr,
               tr_pronunciation, audio, start_ms, end_ms }
badges_def   { id, slug, name_tr, description_tr, rule_json, icon }
content_meta { version, built_at }
```

### 3.3 Kullanıcı tabloları (user.db)

```ts
// db/user.schema.ts (özet)
profile        { id, level, goal, daily_new_words, created_at, updated_at }
word_progress  { word_id, state,            // new | learning | review | relearning
                 due, stability, difficulty, // FSRS alanları
                 reps, lapses, last_review, first_seen, mastered_at }
review_log     { id, word_id, rating, source, // review | game | widget | notification
                 elapsed_ms, reviewed_at }
game_session   { id, type, score, correct, wrong, duration_ms, started_at }
daily_stat     { date, new_words, reviews, minutes, xp, goal_met }
streak         { current, longest, last_active_date, freezes }
user_badge     { badge_id, earned_at }
favorite       { word_id, created_at }
daily_pack     { date, cards_json, generated_at }   // widget ve bildirim kaynağı
```

Kurallar:

- Tarihler UTC ISO saklanır; "gün" hesabı kullanıcının yerel saat dilimine göre yapılır (Europe/Istanbul varsayılan değil, cihazdan okunur).
- Kelime ilerlemesi `word_id` ile içerik tablosuna bağlanır; içerik sürümü değiştiğinde ID'ler sabit kalmalıdır.
- Her yazma işlemi `review_log`'a düşer; istatistikler buradan türetilir, böylece v2'de bulut senkronizasyonu kolaylaşır.

## 4. İçerik stratejisi

Uygulamanın kalitesini kod değil içerik belirler; bu yüzden içerik, uygulamayla paralel ilerleyen ayrı bir üretim hattıdır (`content-pipeline/`). MVP için hedef: **\~1.650 kelime (Pre-A1–A2), 20 kategori, 1.000 örnek cümle, 40 diyalog**.

### 4.1 Kaynaklar

| İhtiyaç | Önerilen kaynak | Not |
| --- | --- | --- |
| Sıklık listesi | New General Service List (NGSL), açık lisanslı | Oxford 3000 gibi ticari listeleri kopyalama; seviye etiketlemesini kendin yap |
| IPA | Wiktionary (CC BY-SA) + elle kontrol | ABD ve İngiltere IPA'sı ayrı alan |
| Örnek cümle | Tatoeba (İngilizce–Türkçe çiftleri, açık lisans) + kendi yazdıkların | Atıf zorunluluğunu "Hakkında" ekranında karşıla |
| Türkçe anlam ve açıklama | Claude API ile taslak + insan kontrolü | Her kelimede en fazla 3 anlam |
| Diyaloglar | Kendi yazdığın senaryolar | Gerçek hayat sahneleri, 6–12 satır |

Her kaynağın lisans koşulları kullanmadan önce kontrol edilmeli ve `content-pipeline/LICENSES.md` dosyasına not edilmeli.

### 4.2 Ses

Ses, uygulamanın en pahalı ve en değerli içeriğidir. Üç seçenek:

| Seçenek | Kalite | Maliyet | Kullanım |
| --- | --- | --- | --- |
| Önceden üretilmiş nöral TTS (ABD + İngiltere sesi) | İyi, tutarlı | Düşük | Tüm kelimeler ve örnek cümleler (MVP) |
| Profesyonel seslendirme (ana dili İngilizce) | En iyi, doğal | Yüksek | Diyaloglar ve "günün cümlesi" |
| Cihazda `expo-speech` | Cihaza göre değişir | Ücretsiz | Yalnızca ses dosyası yoksa yedek |

Öneri: MVP'de kelime ve cümleler nöral TTS ile toplu üretilir, diyaloglar ana dili İngilizce olan seslendirme sanatçılarına kaydettirilir. Ses dosyaları AAC/M4A 64 kbps mono; uygulama boyutunu korumak için Pre-A1–A1 paketle gelir, A2 ve üstü ilk açılışta indirilebilir paket olarak sunulur.

TTS sağlayıcısının çıktıyı ticari uygulamada saklama ve dağıtma iznini verdiğinden emin ol.

### 4.3 Türkçe okunuş kuralları

Türkçe okunuş IPA'dan kural tabanlı üretilir, sonra elle düzeltilir. Vurgulu hece BÜYÜK harfle yazılır.

| IPA | Türkçe yazım | Örnek |
| --- | --- | --- |
| θ | t (veya th) | think → tink |
| ð | d | this → dis |
| æ | e | cat → ket |
| ʌ / ə | a / ı | cup → kap, about → ı-BAUT |
| ɜː / ɝ | ö | bird → börd |
| w | v (ince) | water → VO-tır |
| ʃ / tʃ / dʒ | ş / ç / c | shop → şap, chair → çeır, job → cab |
| ŋ | n(g) | sing → sing |
| iː / uː | i / u (uzun) | see → sii, food → fuud |
| eɪ / aɪ / oʊ / aʊ | ey / ay / ou / av | day → dey, go → gou |

Kurallar `content-pipeline/tr-pronunciation.ts` içinde birim testlerle tutulur; istisnalar (ör. "colonel") bir sözlük dosyasında elle tanımlanır. Ekranda okunuşun yanında küçük bir "yaklaşık" ibaresi bulunur.

### 4.4 Üretim hattı

1. `words.csv`, `sentences.csv`, `dialogs/*.yaml` kaynak dosyaları hazırlanır.
2. `npm run content:enrich` eksik Türkçe anlam, örnek ve okunuşları Claude API ile taslak olarak doldurur (`status: draft`).
3. İnsan kontrolü: taslaklar bir tabloda gözden geçirilir, `status: approved` yapılır.
4. `npm run content:validate` zod şemalarıyla doğrular (boş alan, kırık ses yolu, yinelenen ID, seviye tutarlılığı).
5. `npm run content:audio` eksik ses dosyalarını TTS ile üretir.
6. `npm run content:build` yalnızca onaylı kayıtlardan `assets/content/content.db` üretir ve `content_meta.version` değerini artırır.

### 4.5 Kategoriler (MVP)

Selamlaşma ve tanışma, Sayılar ve zaman, Aile ve insanlar, Ev ve eşyalar, Yemek ve içecek, Restoran ve kafe, Alışveriş, Giyim, Şehir ve yön tarifi, Ulaşım ve seyahat, Havalimanı ve otel, Sağlık ve doktor, Duygular, İş ve ofis, Okul ve eğitim, Hava durumu ve doğa, Hobiler ve spor, Teknoloji ve telefon, Temel fiiller, Sık kullanılan kalıplar.

Diyalog sahneleri bu kategorilere bağlanır: "Kafede sipariş vermek", "Otelde check-in", "Doktorda randevu", "Yol sormak", "İş görüşmesinde tanışma" gibi.

## 5. Özellik özellikleri

Her özellik için davranış ve **kabul kriterleri** aşağıdadır. Claude Code'a bir özelliği yaptırırken ilgili alt bölümü prompt'a ekle; kabul kriterleri testlerin temelidir.

### 5.1 Günlük paket (her şeyin kaynağı)

`lib/daily-pack` her gün için deterministik bir paket üretir; Bugün ekranı, widget ve bildirimler aynı paketi kullanır.

- İçerik: `daily_new_words` kadar yeni kelime (seviye + seçili kategorilerden, sıklık sırasıyla), zamanı gelmiş en fazla 20 tekrar kelimesi, 1 günün cümlesi, 1 günün diyaloğu.
- Widget kartları: yeni ve tekrar kelimelerinden karışık 8–12 kart; her kartta `headword`, `tr_pronunciation`, `meaning_tr`, kısa `example_en`, isteğe bağlı 2 şıklı mini soru.
- Kabul: aynı gün ve aynı kullanıcı durumu için paket her zaman aynı çıkar (seed = tarih); gece yarısı yerel saatte yenilenir; paket `daily_pack` tablosuna yazılır.

### 5.2 Ana ekran widget'ı

| Boyut | İçerik |
| --- | --- |
| Küçük (iOS systemSmall, Android 2x2) | Kelime + Türkçe okunuş; anlam iOS 17+'da "Göster" butonuyla açılır |
| Orta (systemMedium, 4x2) | Kelime, okunuş, anlam, örnek cümle, günlük hedef çubuğu |
| Büyük (systemLarge, 4x4) | Günün 3 kelimesi + günün cümlesi + seri bilgisi |
| Kilit ekranı (iOS accessoryRectangular) | Kelime — anlam, tek satır |

Widget varyantları (ayarlardan seçilir): "Kelime", "Cümle", "Mini sınav" (iOS 17+ butonlu, iki şık). Widget, uygulama temasını ve sistem açık/koyu modunu (`environment.colorScheme`) izler.

Kabul kriterleri:

- iOS'ta uygulama hiç açılmadan kart 08:00–22:00 arası ayarlanan sıklıkta değişir (timeline).
- Android'de kart en geç uygulama açılışında ve arka plan görevi çalıştığında güncellenir.
- Widget'tan görülen kelime, uygulama bir sonraki açılışta `word_seen` olarak kaydedilir (paket indeksinden hesaplanır).
- Widget'a dokunmak uygulamayı açar; mümkünse doğrudan ilgili kelime kartına gider.
- Uzun kelimeler taşmaz; küçük boyutta 14 karakterden uzun kelimelerde yazı küçülür.

### 5.3 Bildirimler

| Tür | Örnek | Eylem |
| --- | --- | --- |
| Kelime hatırlatma | "*commute* (KO-myut): işe gidip gelmek" | Dokun → kelime kartı |
| Mini sınav | "*borrow* ne demek?" | Butonlar: "ödünç almak" / "ödünç vermek" |
| Tekrar zamanı | "12 kelimenin tekrar zamanı geldi (3 dk)" | Dokun → tekrar oturumu |
| Seri koruma | "Serin 7 gün! Bugün 1 dakika yeter." | Dokun → hızlı alıştırma |
| Günün diyaloğu | "Kafede sipariş: 40 saniyelik diyalog" | Dokun → diyalog oynatıcı |

Kurallar:

- Kullanıcı günlük bildirim sayısını (0–12, varsayılan 4) ve sessiz saatleri (varsayılan 22:30–08:00) seçer.
- Planlayıcı her açılışta ve arka plan görevinde **ileriye dönük 3 günlük** bildirimi yeniden kurar. iOS bekleyen yerel bildirimleri 64 ile sınırlar; planlayıcı bu sınırın altında kalır.
- Mini sınav bildirimleri `setNotificationCategoryAsync` ile eylem butonlu kategori kullanır; cevap uygulama açılmadan `review_log`'a yazılır, açılamıyorsa kuyruğa alınıp sonraki açılışta işlenir.
- Bildirim izni onboarding'in sonunda, değeri anlatıldıktan sonra istenir; reddedilirse widget ana kanal olarak öne çıkarılır.
- Kabul: sessiz saatlerde hiç bildirim gitmez; aynı kelime aynı gün iki kez bildirilmez; kullanıcı 3 gün uygulamayı açmazsa bildirimler günde 1'e iner.

### 5.4 Detaylı kelime kartı

Ekran sırası yukarıdan aşağı:

1. Kelime, sözcük türü, CEFR rozeti, favori butonu
2. Türkçe okunuş (büyük), IPA (küçük), ABD ve İngiltere ses butonları, 0.75x yavaş çalma
3. Türkçe anlam(lar) ve kısa İngilizce tanım
4. 2–3 örnek cümle: İngilizce, sesi, Türkçe çevirisi (dokununca açılır); kelime cümle içinde vurgulu
5. Kullanım notu (sık hatalar, kalıplar, eş anlamlılar)
6. "Öğrendim / Tekrar listeme ekle" butonları ve SRS durumu (sonraki tekrar: 3 gün sonra)

Kabul: ses ilk dokunuşta 300 ms içinde başlar; kart çevrimdışı tamamen çalışır; kaydırarak sonraki kelimeye geçilir.

### 5.5 Sesli günlük diyaloglar

- Diyalog listesi seviye ve kategoriye göre filtrelenir; her kartta sahne görseli/ikonu, süre, seviye.
- Oynatıcı: tamamını dinle, satır satır dinle, çalınan satır vurgulanır (`start_ms`/`end_ms`), hız 0.75x / 1x.
- Görünüm modları: İngilizce + Türkçe, yalnız İngilizce, yalnız dinle (metin gizli).
- Her satırda Türkçe okunuş göster/gizle; satırdaki kelimeye dokununca kelime kartı alt sayfada açılır.
- Diyalog sonunda 3 soruluk dinleme anlama testi.

### 5.6 Hatırla: SRS tekrar oturumu

- Kart ön yüzü: kelime (İngilizce → Türkçe) veya anlam (Türkçe → İngilizce), yön rastgele; ipucu yok.
- "Cevabı göster" sonrası 4 buton: Tekrar / Zor / İyi / Kolay → `ts-fsrs` yeni `due` hesaplar.
- Oyunlardan, widget ve bildirim sınavlarından gelen cevaplar da SRS'e düşük ağırlıklı sinyal olarak yansır (doğru = İyi, yanlış = Tekrar; yalnızca kelimenin zamanı gelmişse).
- Kabul: oturum en fazla 20 kart; yarıda kalırsa ilerleme kaybolmaz; 5 kez "Tekrar" alan kelime "zor kelimeler" listesine girer.

### 5.7 Oyunlar

| Oyun | Mekanik | Pekiştirdiği | Kabul |
| --- | --- | --- | --- |
| Eşleştirme | 5+5 kart (İngilizce–Türkçe), 60 sn, kombo puan | Hız, tanıma | Yanlış eşleşmede titreşim + 2 sn ceza; süre sonunda skor ve hatalı kelimeler |
| Boşluk doldurma | Cümlede eksik kelime, 4 şık | Bağlamda kullanım | Çeldiriciler aynı sözcük türü ve seviyeden |
| Dinle-bul | Ses çalar, 4 yazılı şık | Dinleme, telaffuz tanıma | Sesi tekrar çalma butonu; yavaş mod |
| Cümle tamamlama | Karışık kelime bloklarını sıraya diz | Söz dizimi | Sürükle-bırak ve dokun-ekle; birden fazla doğru sıra desteklenir |
| Hızlı alıştırma | 5 soruluk karışık mini tur (60 sn) | Günlük alışkanlık | Bugün ekranından tek dokunuşla |

Oyun kelimeleri öncelik sırasıyla: zamanı gelmiş tekrarlar → son 7 günde öğrenilenler → seçili kategori. Oyun motoru ortak bir `QuestionGenerator` arayüzü kullanır; yeni oyun eklemek tek dosya olmalı.

### 5.8 Kategoriler

- Kategori listesi: ikon, ad, kelime sayısı, ilerleme halkası (öğrenilen / toplam).
- Kategori detayı: kelime listesi (durum rozetiyle), "Bu kategoriyi çalış" (yeni kelimeler), "Bu kategoriyle oyna", kategori diyalogları.
- Kullanıcı günlük paket için odak kategorileri seçebilir (en fazla 3).
- "Öğrenildi" tanımı: FSRS `state = review` ve `stability ≥ 21 gün`.

### 5.9 İlerleme ve motivasyon

- Bugün ekranı üstünde günlük hedef halkası (yeni kelime + tekrar + dakika).
- İlerleme ekranı: seri (güncel / en uzun), 12 haftalık aktivite ısı haritası, haftalık çubuk grafik, seviye bazlı öğrenilen kelime sayısı, kategori bazlı ilerleme, zor kelimeler.
- XP: yeni kelime 10, doğru tekrar 5, oyun doğru cevabı 2, diyalog tamamlama 15.
- Seri dondurma: her 7 günlük seride 1 dondurma hakkı (en fazla 2 birikir).

### 5.10 Rozetler

| Rozet | Koşul |
| --- | --- |
| İlk Adım | İlk 5 kelimeyi öğren |
| Ateş Başladı / Haftalık / Aylık | 3 / 7 / 30 günlük seri |
| Kelime Avcısı | 100 / 500 / 1.000 kelime öğren |
| Kulak Dolgunu | 25 diyalog dinle |
| Şimşek | Eşleştirmeyi 30 sn altında hatasız bitir |
| Kategori Ustası | Bir kategorinin tüm kelimelerini öğren |
| Erkenci / Gece Kuşu | 08:00 öncesi / 23:00 sonrası alıştırma |
| Seviye Atladın | Bir CEFR seviyesindeki kelimelerin %80'ini öğren |

Rozet kuralları `badges_def.rule_json` içinde veri olarak tanımlanır; `lib/badges` her `review_log` yazmasından sonra kuralları değerlendirir.

### 5.11 Temalar ve görünüm

- Mod: Açık / Koyu / Sistem.
- Vurgu rengi: 6 hazır palet (ör. Okyanus, Orman, Gün batımı, Lavanta, Grafit, Nar).
- Yazı boyutu: Küçük / Normal / Büyük (sistem dinamik yazı boyutuna da uyar).
- Kart stili: Düz / Gradyan; animasyonları azalt seçeneği (sistem ayarını izler).
- Widget görünümü: uygulama vurgu rengini kullan / sade.
- Tüm renkler `lib/theme` token'larından gelir; bileşenlerde sabit renk yazılmaz. Koyu modda kontrast oranı en az 4.5:1.

### 5.12 Onboarding

1. Karşılama ve değer önerisi (3 ekran)
2. Hedef: iş, seyahat, sınav, genel
3. Seviye seçimi veya 15 soruluk yerleştirme testi
4. Günlük kelime hedefi (3 / 5 / 10 / 15)
5. Bildirim saatleri ve izin
6. Widget ekleme rehberi (iOS ve Android için ayrı animasyonlu adımlar)
7. İlk 5 kelime ile ilk mini oturum

## 6. Yol haritası

Tek kişi ve Claude Code ile MVP yaklaşık **15 haftada** tamamlanır (haftada \~20 saat varsayımıyla). Riskli kısım (widget) erken bir prototiple doğrulanır; içerik hattı tüm fazlar boyunca paralel ilerler. Her fazın sonunda çalışan bir build ve geçen testler olmalı.

&#91;embedded content: MVP yol haritası · 8 faz, 15 hafta\]

Fazlar sıralıdır; içerik üretimi 2. haftadan yayına kadar arka planda sürer.

### Faz 0 — Kurulum ve widget spike (1 hafta)

- [x] `npx create-expo-app` ile TypeScript projesi, `expo-router`, ESLint + Prettier, strict TS
- [ ] EAS kurulumu; development build (iOS simülatör + Android emulator + gerçek cihaz)
- [x] `expo-widgets` config plugin'i (`enableAndroid: true`, `android.package`, iOS `groupIdentifier`)
- [ ] Sabit veriyle "Hello Word" widget'ı: iOS'ta `updateTimeline`, Android'de `updateSnapshot` denemesi
- [ ] Widget'a dokununca belirli ekrana derin bağlantı deneyi; sonucu `docs/decisions/001-widget.md` dosyasına yaz
- [x] CLAUDE.md ve klasör iskeleti

Bitti tanımı: iki platformda widget gerçek cihazda görünür ve uygulamadan güncellenir.

### Faz 1 — Veri katmanı ve içerik hattı (2 hafta)

- [x] Drizzle şemaları (`content.db` + `user.db`), migration'lar, repository fonksiyonları
- [x] `content-pipeline`: CSV/YAML okuma, zod doğrulama, Türkçe okunuş üreticisi + testleri, `content.db` derleme
- [x] 200 kelimelik pilot içerik (Pre-A1), 5 kategori, 5 diyalog
- [ ] TTS ile pilot ses üretimi, `assets/audio` düzeni
- [x] Uygulama açılışında content.db kopyalama ve sürüm kontrolü

Bitti tanımı: uygulama açılışta içeriği yükler, bir test ekranında kelimeleri listeler.

### Faz 2 — Tasarım sistemi, Bugün ekranı, kelime kartı (2 hafta)

- [x] `lib/theme`: token'lar, açık/koyu, vurgu renkleri, yazı boyutu ölçeği
- [x] Ortak bileşenler: Card, AudioButton, LevelBadge, ProgressRing, BottomSheet
- [x] `lib/audio` servisi (`expo-audio`, önbellek, hız ayarı, TTS yedeği)
- [x] Detaylı kelime kartı (5.4)
- [x] `lib/daily-pack` + Bugün ekranı (5.1)
- [x] Tab navigasyonu ve boş ekran durumları

Bitti tanımı: kullanıcı günün kelimelerini görür, kartı açar, iki aksanla dinler.

### Faz 3 — SRS, Hatırla ve oyunlar (3 hafta)

- [x] `lib/srs` (`ts-fsrs` sarmalayıcı) + birim testleri
- [x] Tekrar oturumu ekranı (5.6)
- [x] `QuestionGenerator` + çeldirici seçimi
- [x] Eşleştirme oyunu (Reanimated, haptik)
- [x] Boşluk doldurma, Dinle-bul, Cümle tamamlama
- [x] Hızlı alıştırma ve oyun sonu ekranı

Bitti tanımı: oyun ve tekrar cevapları `review_log`'a yazılır ve SRS tarihlerini günceller.

### Faz 4 — Widget (2 hafta)

- [x] Widget bileşenleri: küçük, orta, büyük, iOS kilit ekranı (5.2)
- [x] `widgets/sync.ts`: günlük paket → timeline (iOS) / snapshot (Android)
- [x] iOS 17+ butonlu "Göster" ve mini sınav varyantları
- [x] `expo-background-task` ile periyodik tazeleme
- [x] Widget ayarları ekranı ve onboarding widget rehberi

Bitti tanımı: widget bir gün boyunca uygulama açılmadan (iOS) en az 8 farklı kart gösterir.

### Faz 5 — Bildirimler (1 hafta)

- [x] `notifications/schedule.ts`: 3 günlük kayan plan, sessiz saatler, 64 sınırı
- [x] Eylem butonlu mini sınav kategorisi ve cevap işleme
- [x] Bildirimden derin bağlantı (expo-router)
- [x] Bildirim ayarları ekranı

Bitti tanımı: 5.3'teki kabul kriterleri Maestro veya elle test listesiyle geçer.

### Faz 6 — Diyaloglar, kategoriler, ilerleme, rozetler, temalar (2 hafta)

- [x] Diyalog listesi ve oynatıcı (5.5)
- [x] Kategori ekranları (5.8)
- [x] İlerleme ekranı, seri ve XP (5.9)
- [x] Rozet motoru ve rozet ekranı (5.10)
- [x] Tema ayarları (5.11) ve onboarding (5.12)

### Faz 7 — İçerik tamamlama, cila, yayın (2 hafta)

- [ ] İçerik MVP hedefine tamamlanır (\~1.650 kelime, 40 diyalog), insan kontrolü biter
- [ ] Performans: soğuk açılış < 2 sn, liste kaydırma 60 fps
- [x] Erişilebilirlik: ekran okuyucu etiketleri, dinamik yazı boyutu
- [ ] Sentry, PostHog olayları, gizlilik politikası ve KVKK aydınlatma metni
- [ ] TestFlight ve Google Play kapalı test (en az 10 kullanıcı, 1 hafta)
- [ ] Mağaza görselleri (widget'ı öne çıkaran ekran görüntüleri), EAS Submit

### Sonrası (v1.1 ve v2)

- v1.1: B1 içeriği, daha fazla diyalog, widget varyantları
- v2: hesap + Supabase senkronizasyonu, telaffuz pratiği (konuşma tanıma), abonelik, iOS Live Activities ile "günlük hedef" takibi

## 7. Claude Code ile çalışma rehberi

En verimli düzen: **bir oturum = bir görev listesi maddesi**. Claude Code'a her seferinde bu plandan ilgili bölümü verip önce plan, sonra kod, sonra test istersin. Bu dokümanı Markdown olarak dışa aktarıp repoda `docs/PLAN.md` olarak tutman önerilir.

### 7.1 Çalışma kuralları

1. Her göreve plan modunda başla; Claude Code'un önerdiği dosya listesini onaylamadan kod yazdırma.
2. Expo API'leri hızlı değişiyor: Claude Code'dan ilgili Expo doküman sayfasının `.md` sürümünü (ör. `https://docs.expo.dev/versions/latest/sdk/widgets.md`) okumasını iste; tahmine dayalı API kullanımını engeller.
3. Domain mantığı (`lib/`) her zaman önce testle yazılır; UI sonra.
4. Her görev sonunda: `npm run typecheck && npm run lint && npm test` geçmeli, sonra commit.
5. Native değişiklik (config plugin, yeni native paket) sonrası `npx expo prebuild --clean` ve yeni dev build gerekir; Claude Code'a bunu hatırlatmasını CLAUDE.md'de söyle.
6. Alınan mimari kararları `docs/decisions/` altına kısa ADR dosyaları olarak yazdır; sonraki oturumlar bağlamı buradan alır.
7. Büyük ekranları tek seferde değil, önce iskelet + sahte veri, sonra gerçek veri bağlantısı olarak iki adımda yaptır.

### 7.2 CLAUDE.md şablonu

```markdown
# Proje: İngilizce Kelime Widget Uygulaması

Türkçe konuşanlar için widget ve bildirim öncelikli İngilizce öğrenme uygulaması.
Tam plan: docs/PLAN.md. Kararlar: docs/decisions/.

## Teknoloji
- Expo SDK 58, React Native New Architecture, TypeScript strict
- expo-router, expo-sqlite + drizzle-orm, zustand, react-native-mmkv
- expo-audio, expo-notifications, expo-widgets (+ @expo/ui), expo-background-task
- ts-fsrs, zod, reanimated, gesture-handler, expo-haptics
- Development build zorunlu; Expo Go KULLANILMAZ.

## Komutlar
- npm run ios / npm run android        # dev build ile çalıştır
- npm run typecheck && npm run lint && npm test
- npm run content:build                # content.db üret
- npx expo prebuild --clean            # native config değişince

## Kurallar
- Arayüz metinleri Türkçe, lib/i18n/tr.ts içinde; bileşene sabit metin yazılmaz.
- Renk, boşluk, yazı boyutu yalnızca lib/theme token'larından.
- lib/ altındaki kod saf TypeScript, React import etmez, birim testlidir.
- DB erişimi yalnızca db/repositories üzerinden.
- Widget bileşenleri 'widget' direktifli: yalnızca @expo/ui, hook/import/async yok,
  modül düzeyi sabitlere erişim yok; tüm veri props ile.
- Android widget'ında timeline yok: updateSnapshot kullan.
- Expo API'si kullanmadan önce ilgili docs.expo.dev sayfasının .md sürümünü oku.
- Tarih/gün hesabı cihazın yerel saat dilimine göre; DB'de UTC ISO.
- Native config değiştiğinde kullanıcıya yeni dev build gerektiğini söyle.
```

### 7.3 Faz bazlı örnek prompt'lar

**Faz 0 — widget spike:**

> docs/PLAN.md bölüm 2.2'yi oku. expo-widgets dokümanının .md sürümünü incele. iOS ve Android için (enableAndroid) tek bir "DailyWord" widget'ı kur: sabit props ile kelime, okunuş ve anlam göstersin. Uygulamada bir test butonu updateSnapshot ile kelimeyi değiştirsin; iOS'ta ayrıca 5 dakika arayla 3 girişli updateTimeline denensin. Önce plan sun, app.config.ts değişikliklerini göster.

**Faz 1 — şema:**

> PLAN.md bölüm 3.2 ve 3.3'e göre drizzle şemalarını oluştur. content.db salt okunur ve assets'ten kopyalanır, user.db migration'lıdır. Repository fonksiyonlarını ve bellek içi SQLite ile çalışan testlerini yaz.

**Faz 1 — Türkçe okunuş:**

> content-pipeline/tr-pronunciation.ts dosyasını PLAN.md 4.3'teki tabloya göre yaz. Girdi ABD IPA'sı, çıktı heceli ve vurgulu hecesi büyük harfli Türkçe okunuş. Önce 30 örnek kelimelik test tablosu yaz, sonra uygulamayı testleri geçecek şekilde geliştir. İstisnalar için overrides.json kullan.

**Faz 2 — kelime kartı:**

> PLAN.md 5.4'e göre app/word/\[id\].tsx ekranını yap. Önce sahte veriyle görsel iskelet, tema token'larını kullan, açık ve koyu modu kontrol et. Ses için lib/audio servisini kullan. Kabul kriterlerini test listesi olarak çıkar.

**Faz 3 — SRS:**

> lib/srs içinde ts-fsrs'i saran bir servis yaz: rate(wordId, rating, source), getDue(limit), getStats(). source = game|widget|notification ise PLAN.md 5.6'daki düşük ağırlık kuralını uygula. Önce testler.

**Faz 4 — widget senkronu:**

> widgets/sync.ts yaz: daily\_pack'ten kartları al, iOS'ta 08:00–22:00 arasına yayılmış updateTimeline girişleri üret (sıklık ayardan), Android'de saate göre doğru kartı seçip updateSnapshot çağır. Zaman hesabını saf fonksiyon olarak ayır ve test et. Uygulama açılışında ve background task'ta çağrılsın.

**Faz 5 — bildirim planlayıcı:**

> notifications/schedule.ts yaz: PLAN.md 5.3 kuralları (3 günlük kayan plan, sessiz saatler, iOS 64 sınırı, aynı kelime günde 1 kez, 3 gün inaktiflikte günde 1'e düş). Planlama mantığı saf fonksiyon + testler; expo-notifications çağrıları ince bir adaptörde.

### 7.4 Oturum sonu kontrol listesi

- [ ] Typecheck, lint, testler geçti
- [ ] Açık ve koyu modda ekran kontrol edildi
- [ ] iOS ve Android'de en az bir kez çalıştırıldı
- [ ] Gerekirse ADR yazıldı, PLAN.md'deki madde işaretlendi
- [ ] Commit mesajı faz ve madde numarasını içeriyor

## 8. Test, yayın, analitik ve riskler

En büyük teknik risk widget'ın Android tarafı ve widget'tan derin bağlantıdır; ikisi de Faz 0'da prototiple doğrulanır. En büyük ürün riski içerik kalitesidir; içerik hattı ilk haftadan başlar.

### 8.1 Test stratejisi

| Katman | Araç | Kapsam |
| --- | --- | --- |
| Birim | Jest | SRS, günlük paket, bildirim planlayıcı, rozet motoru, Türkçe okunuş, widget zaman hesabı (hedef: lib/ için %80+) |
| Bileşen | React Native Testing Library | Kelime kartı, oyun ekranları, tekrar oturumu |
| Uçtan uca | Maestro | Onboarding, ilk oturum, bir oyun, ayar değişikliği |
| Elle (cihazda) | Test listesi | Widget yerleşimi ve güncelleme, bildirim eylemleri, sessiz saatler, koyu mod |
| İçerik | `content:validate` | Şema, ses dosyası varlığı, yinelenen kayıt |

Zaman bağımlı mantıkta (gün değişimi, seri, bildirim) saat her zaman parametre olarak verilir; testler sahte saatle çalışır.

### 8.2 Analitik olayları (PostHog)

- Huni: `onboarding_completed`, `notification_permission`, `widget_added`, `first_word_learned`, `day1/day7/day30_retained`
- Öğrenme: `word_seen` (kaynak: widget/bildirim/uygulama), `recall_answered`, `game_finished`, `dialog_completed`
- Kuzey yıldızı metriği: **haftada en az 4 gün aktif kullanıcı oranı**
- Kişisel veri gönderilmez; kelime kimlikleri dışında içerik loglanmaz.

### 8.3 Yayın

- EAS Build profilleri: `development`, `preview` (iç test), `production`.
- EAS Update ile JS düzeltmeleri; native değişiklik içeren sürümler mağaza üzerinden.
- App Store: gizlilik etiketleri, widget'ı gösteren ekran görüntüleri, App Group yapılandırması.
- Google Play: veri güvenliği formu, bildirim izni (Android 13+), kapalı test kanalı.
- Türkiye için KVKK aydınlatma metni ve gizlilik politikası; analitik için açık rıza ekranı.
- Ses ve içerik kaynakları için atıf ekranı ("Hakkında / Lisanslar").

### 8.4 Riskler

| Risk | Etki | Önlem |
| --- | --- | --- |
| Android widget'ı Jetpack Compose bileşenlerinin yalnızca bir alt kümesini destekliyor | Tasarım kısıtlı, "View not found" hataları | Android widget tasarımını sade tut; desteklenen bileşen listesini Faz 0'da çıkar |
| Android'de timeline yok, arka plan görevi sistemin insafında | Kart gün içinde seyrek değişebilir | Açılış, bildirim etkileşimi ve background task'ta güncelle; beklentiyi buna göre kur |
| Standart widget'tan belirli ekrana derin bağlantı dokümante değil | Widget'tan kelime kartına doğrudan gidilemeyebilir | Faz 0 spike; olmazsa uygulama açılışında "widget'taki kelime" kartını göster |
| Widget butonları iOS 17+ gerektiriyor | Eski iOS'ta mini sınav çalışmaz | iOS 16'da salt görüntü varyantına düş |
| iOS 64 bekleyen bildirim sınırı | Uzun vadeli plan kurulamaz | 3 günlük kayan plan, her açılışta yeniden kur |
| `expo-widgets` yeni bir kütüphane, API değişebilir | SDK yükseltmesinde kırılma | Widget kodunu `widgets/` içinde izole tut; SDK sürümünü sabitle |
| İçerik ve ses lisansı | Mağazadan kaldırılma, hukuki risk | Yalnızca açık lisanslı kaynak + kendi üretim; LICENSES.md |
| Türkçe okunuş yanlış öğretebilir | Kullanıcı güveni | "Yaklaşık" ibaresi, IPA ve ses her zaman yanında; insan kontrolü |
| Bildirim yorgunluğu | Kaldırma, izin iptali | Varsayılan 4/gün, inaktiflikte azaltma, kolay ayar |

### 8.5 Kaynaklar

- [Expo Widgets dokümanı (SDK 58)](https://docs.expo.dev/versions/latest/sdk/widgets/)
- [Expo Widgets — sonraki SDK (Android ayrıntıları)](https://docs.expo.dev/versions/unversioned/sdk/widgets)
- [Expo blog: iOS widget'ları SDK 56'da kararlı](https://expo.dev/blog/ios-widgets-and-live-activities-in-expo)
- [Expo blog: Expo'da widget'lar ve Live Activities](https://expo.dev/blog/home-screen-widgets-and-live-activities-in-expo)
