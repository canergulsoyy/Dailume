# Yayın rehberi (PLAN Faz 7, 8.3) — iOS

Bu adımlar Apple Developer hesabı ve EAS oturumu gerektirir; bilgisayarında sen çalıştırırsın.

## 1. Ortam değişkenleri (Sentry / PostHog)
Anahtarlar koda yazılmaz; EAS ortamlarında tutulur. Kullanıcı rıza vermedikçe hiçbir olay gönderilmez
(`features/analytics/index.ts`).

```
npx eas-cli env:create --environment production --name EXPO_PUBLIC_SENTRY_DSN --value "<dsn>" --visibility plaintext
npx eas-cli env:create --environment production --name EXPO_PUBLIC_POSTHOG_KEY --value "<anahtar>" --visibility plaintext
# İsteğe bağlı (AB veri merkezi varsayılan):
npx eas-cli env:create --environment production --name EXPO_PUBLIC_POSTHOG_HOST --value "https://eu.i.posthog.com" --visibility plaintext
# Sentry kaynak haritaları için (gizli):
npx eas-cli env:create --environment production --name SENTRY_ORG --value "<org>" --visibility plaintext
npx eas-cli env:create --environment production --name SENTRY_PROJECT --value "<proje>" --visibility plaintext
npx eas-cli env:create --environment production --name SENTRY_AUTH_TOKEN --value "<token>" --visibility secret
```
Aynısını iç test için `preview` ortamına da ekleyebilirsin.

## 2. İçerik
Yayın derlemesi yalnızca **onaylı** içerikle yapılır:
```
npm run content:enrich        # bekleyen kelimeleri taslak olarak doldur (Claude API) — ya da data/enrich/*.psv + content:apply-enrich
npm run content:autoapprove   # otomatik kalite kapısı: geçen taslakları onaylar (ADR 004)
npm run content:review        # isteğe bağlı: http://127.0.0.1:4321 elle düzeltme
npm run content:validate
npm run content:build         # yalnız approved; taslak varsa build:dev yerine bunu kullan
```

## 3. TestFlight (iç test, en az 10 kullanıcı / 1 hafta)
```
npx eas-cli build --profile production --platform ios
npx eas-cli submit --platform ios --latest
```
`submit` ilk seferde App Store Connect uygulama kaydını ve API anahtarını sorar.
App Store Connect → TestFlight → "Internal/External Testing" grubuna test kullanıcılarını ekle.

## 4. App Store Connect formları
- **Gizlilik etiketleri ("App Privacy")**: Veri toplanır mı? Rıza ile:
  - *Kullanım verisi* (ürün etkileşimi) — kimliğe bağlı değil, izleme amaçlı değil (PostHog)
  - *Tanılama* (çökme verisi) — kimliğe bağlı değil (Sentry)
  - Öğrenme verileri yalnız cihazda kalır → "toplanmaz".
- **Şifreleme**: `ITSAppUsesNonExemptEncryption = false` app.config'te ayarlı.
- **Yaş derecelendirmesi**: 4+.
- **Gizlilik politikası URL'si**: zorunlu — KVKK aydınlatma metniyle birlikte yayınlanmalı
  (uygulamadaki metin `lib/i18n/tr.ts` → `privacy.kvkk`; **hukuki inceleme gerekir**).
- **Gizlilik bildirimi (Privacy Manifest)**: prebuild çıktısında `PrivacyInfo.xcprivacy` oluştuğunu kontrol et;
  App Store Connect yükleme sırasında eksik "required reason API" uyarısı verirse `ios.privacyManifests`
  alanını app.config.ts'e ekle.

## 5. Mağaza görselleri
Plan: widget'ı öne çıkaran ekran görüntüleri. Öneri sırası (6.9" ve 6.5" iPhone):
1. Ana ekranda orta boy widget + "Her gün 5 kelime, uygulamayı açmadan"
2. Kilit ekranı widget'ı + mini sınav
3. Bugün ekranı (hedef halkası)
4. Kelime kartı (Türkçe okunuş + ABD/İngiltere sesi)
5. Eşleştirme oyunu
6. Diyalog oynatıcı
Görüntüleri dev build'de koyu ve açık modda al; metin katmanlarını Figma vb. ile ekle.

## 6. Yayın sonrası
- JS düzeltmeleri: `npx eas-cli update --channel production --message "..."` (runtimeVersion = appVersion;
  native değişiklik varsa yeni build + mağaza).
- Kuzey yıldızı metriği (PLAN 8.2): haftada en az 4 gün aktif kullanıcı oranı — PostHog'da
  `recall_answered` / `word_seen` olaylarından haftalık aktif gün sayısı.

## Kontrol listesi
- [ ] `npm run typecheck && npm run lint && npm test` geçti
- [ ] `npx expo-doctor` 20/20
- [ ] İçerik onaylı (`content:validate` taslak sayısı 0)
- [ ] e2e/MANUAL-TESTS.md cihazda tamamlandı
- [ ] KVKK metni hukuki incelemeden geçti, gizlilik politikası URL'si hazır
- [ ] Sentry/PostHog anahtarları production ortamında
- [ ] TestFlight'ta en az 10 kullanıcı, 1 hafta
