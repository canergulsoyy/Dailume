# Proje: Dailume — İngilizce Kelime Widget Uygulaması

Türkçe konuşanlar için widget ve bildirim öncelikli İngilizce öğrenme uygulaması.
Tam plan: docs/PLAN.md. Kararlar: docs/decisions/. Mobil tasarım ilkeleri: .claude/skills/mobile-design.

## Teknoloji
- Expo SDK 58, React Native 0.88 (New Architecture), TypeScript strict
- expo-router, expo-sqlite + drizzle-orm, zustand, react-native-mmkv
- expo-audio (+ expo-speech yedeği), expo-notifications, expo-widgets (+ @expo/ui), expo-background-task
- ts-fsrs v6 (FSRS-7; async `DefaultScheduler`), zod v4, reanimated 4, gesture-handler 3 (hook API), expo-haptics
- Development build zorunlu; Expo Go KULLANILMAZ.

## Komutlar
- npm start                              # dev client için Metro
- npm run ios / npm run android          # yerel dev build (macOS/Android SDK gerekir)
- eas build --profile development --platform ios   # Windows'ta iPhone için dev build
- npm run typecheck && npm run lint && npm test
- npm run content:validate && npm run content:build  # yalnız onaylı içerik
- npm run content:build:dev              # taslaklar dahil (geliştirme)
- npm run content:skeleton               # data/skeleton.txt -> words.csv (status=pending)
- npm run content:enrich / content:audio # Claude API / TTS ile taslak içerik ve ses
- npm run content:apply-enrich / content:autoapprove  # PSV taslaklarını uygula / otomatik kalite kapısıyla onayla
- npm run content:review                 # http://127.0.0.1:4321 isteğe bağlı elle düzeltme
- npm run assets:icons                   # ikon + açılış görseli (scripts/generate-icons.mjs)
- npm run db:generate                    # şema değişince migration üret
- npx expo export --platform ios         # Metro bundle doğrulaması
- npx expo prebuild --clean              # native config değişince

## Klasörler
- app/ ekranlar · components/ ortak UI · features/ hook+store+servis · lib/ saf domain
- db/ şema, migration, repository · widgets/ widget bileşenleri + senkron · notifications/ · tasks/ arka plan
- content-pipeline/ CSV/YAML -> zod -> content.db (+ ses) · e2e/ Maestro + elle test listesi

## Kurallar
- Arayüz metinleri Türkçe, lib/i18n/tr.ts içinde; bileşene sabit metin yazılmaz (widget metinleri props ile gider).
- Renk, boşluk, yazı boyutu yalnızca lib/theme token'larından; kontrast ≥ 4.5:1 (tokens.test.ts doğrular).
- lib/ altındaki kod saf TypeScript, React import etmez, birim testlidir (lib/audio native modül sarmalayıcısıdır, istisna).
- DB erişimi yalnızca db/repositories üzerinden. Öğrenme olayları features/learning/service.ts üzerinden yazılır
  (review_log + istatistik + seri + rozet tek yerde).
- Widget bileşenleri 'widget' direktifli: yalnızca @expo/ui, hook/import/async yok,
  modül düzeyi sabitlere erişim yok; tüm veri (renk ve metin dahil) props ile.
- Android widget'ında timeline yok: updateSnapshot kullan. Android'de yalnızca dokümandaki Compose alt kümesi.
- Expo API'si kullanmadan önce ilgili docs.expo.dev sayfasının .md sürümünü oku; kurulu tipleri kontrol et.
- Tarih/gün hesabı cihazın yerel saat dilimine göre (lib/core/date.ts); DB'de UTC ISO. Saat her zaman parametre.
- Dokunma hedefi ≥ 48dp, birincil eylem altta (başparmak bölgesi), her ekranda yükleniyor/hata/boş durumu.
- Uzun listeler FlatList + memo'lu satır + keyExtractor; render sırasında Date.now()/ref erişimi yok (React Compiler lint).
- Native config değiştiğinde kullanıcıya yeni dev build gerektiğini söyle.
- `app/` altında `*.test.tsx` adlı dosya oluşturma (Jest test sanır); ekran testleri tests/ altında.
- Bileşen testleri: Testing Library 14 — `await render(...)`, `await fireEvent.press(...)`; native sahteler tests/setup-native.ts.
- Bildirimler artımlı senkronlanır (lib/scheduler diffSchedule); hepsini silip yeniden kurma.
- Yayın adımları: docs/RELEASE.md.
