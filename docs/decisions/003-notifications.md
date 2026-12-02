# ADR 003 — Bildirim planlayıcı

Tarih: 2026-12-01 · Durum: Kabul edildi

- Planlama saf fonksiyon (`lib/scheduler`), expo-notifications çağrıları ince adaptörde (`notifications/schedule.ts`).
- Her açılışta, ön plana dönüşte ve arka plan görevinde 3 günlük plan baştan kurulur; iOS sınırı için en fazla 60.
- Bugünün paketi kaydedilir; sonraki iki günün içeriği `previewDailyPack` ile kaydedilmeden önizlenir.
- Mini sınav şıkları bildirime özeldir → kategori kimliği bildirim kimliği + şıkların özetinden türetilir
  (`quizCategoryFor`). Böylece bildirim merkezinde bekleyen eski bir bildirimin butonları başka şıklara dönüşmez.
- **Güncelleme (2026-12-02):** Plan artımlı uygulanır (`diffSchedule`): kurulu bildirimlerin imzası MMKV'de
  tutulur; yalnızca değişen/eksik olanlar iptal edilip kurulur. Kullanılmayan kategoriler, planda ve bildirim
  merkezinde (`getPresentedNotificationsAsync`) referansı yoksa silinir. Önceki "her açılışta hepsini sil/kur"
  yaklaşımı hem gereksiz işti hem de bekleyen bildirimlerin butonlarını bozabiliyordu.
- Cevap işleme: ön planda listener, arka planda `Notifications.registerTaskAsync` görevi; DB açılamazsa MMKV kuyruğu.
