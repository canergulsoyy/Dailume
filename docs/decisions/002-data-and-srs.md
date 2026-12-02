# ADR 002 — Veri katmanı, içerik sürümü ve SRS

Tarih: 2026-12-01 · Durum: Kabul edildi

- **İki DB:** `content.db` (salt okunur, `assets/content`'ten `importDatabaseFromAssetAsync` ile kopyalanır,
  paketteki `content-version.json` farklıysa üzerine yazılır) ve `user.db` (drizzle migration, `migrate()` —
  hook değil; arka plan görevi React ağacı olmadan da açabilsin).
- Repository'ler `BaseSQLiteDatabase<'sync'>` tipinde: uygulamada expo-sqlite, testlerde better-sqlite3 (bellek içi).
- **SRS:** ts-fsrs v6 (FSRS-7, `enableFuzz: false`). `word_progress`'e plana ek olarak `stability_fast`,
  `learning_step`, `scheduled_days` alanları eklendi (FSRS-7 kartının kalıcı durumu).
- Düşük ağırlık kuralı (5.6): oyun/widget/bildirim cevabı yalnızca kelime zamanı gelmişse uygulanır.
- `review_log` plana ek `event` ve `day` sütunları taşır (öğrenme döngüsü olayları + yerel gün sorguları).
- İçerikte plana ek tablo `dialog_questions` (diyalog sonu 3 soru) ve `sentences.alt_en`
  (cümle tamamlamada birden fazla doğru sıra).
- Bugün ekranında kelimeyi görmek SRS kaydı açmaz; kelime kartı açılınca (Anla) tanıtılır.
  Widget/bildirimde görülen kelime doğrudan SRS'e girer.
