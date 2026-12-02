# ADR 001 — Widget mimarisi ve derin bağlantı (Faz 0 spike)

Tarih: 2026-12-01 · Durum: Kabul edildi (cihaz doğrulaması bekliyor)

## Bağlam
Plan 2.2 / 8.4: widget ayrı runtime'da çalışır; Android'de timeline yok; widget'tan belirli ekrana
derin bağlantı Expo dokümanında tanımlı değil.

## İncelenen kaynaklar
- docs.expo.dev/versions/latest/sdk/widgets.md (SDK 58, expo-widgets ~58.0.30)
- Kurulu @expo/ui 58.0.30 tip tanımları

## Kararlar
1. Tek widget türü `DailyWord`; platform dosyaları: `DailyWordWidget.ios.tsx` (SwiftUI) ve
   `DailyWordWidget.android.tsx` (Compose). Aynı props (`widgets/types.ts`), renk ve metinler dahil.
2. iOS: `updateTimeline` ile 08:00–22:00 arası (varsayılan 90 dk) kart rotasyonu.
   Android: `updateSnapshot`; aynı formülle (`lib/daily-pack/widget-schedule.ts`) o anki kart seçilir.
3. iOS 17+ etkileşim: `Button onPress` yeni props döndürür ("Göster", mini sınav). Cevaplar
   `addUserInteractionListener` ile yalnızca uygulama canlıyken kayda geçer (doküman bunu "durum senkronu" diye tanımlar).
4. **Derin bağlantı:** @expo/ui SwiftUI modifier listesinde `widgetURL(url)` var (SwiftUI'nin standart
   widget URL'i). Kök görünüme `widgetURL('dailume://word/<id>?src=widget')` verildi; expo-router bunu
   `app/word/[id].tsx`'e yönlendirir. Android Compose widget alt kümesinde tıklama/URL modifier'ı yok →
   dokunuş uygulamayı açar.
5. **Yedek (plan 8.4):** Bugün ekranında "Widget'taki kelime" kartı (o anki widget kartı) gösterilir.
6. iOS widget'larında `widgetSize` yok; Android `widgetSize` SDK 58 tiplerinde yok → güvenli cast ile
   okunur, yoksa orta boy düzen.

## Açık doğrulamalar (gerçek cihaz)
- [ ] iOS'ta `widgetURL` dokunuşunun kelime kartını açtığı
- [ ] Android widget'ın Compose alt kümesiyle "View not found" vermeden çizildiği
- [ ] Widget bundle'ının (`'widget'` direktifi) prebuild sırasında derlendiği

## Sonuçlar
Widget kodu `widgets/` içinde izole; SDK yükseltmesinde yalnız bu klasör etkilenir.
