# Elle test listesi (cihazda) — PLAN 8.1

Widget ve bildirimler simülatörde/E2E'de güvenilir test edilemez; gerçek cihazda kontrol edilir.

## Widget (Faz 4)
- [ ] iOS: küçük / orta / büyük / kilit ekranı boyutları eklenebiliyor, metin taşmıyor (14+ karakterli kelime küçülüyor)
- [ ] iOS: uygulama hiç açılmadan 08:00–22:00 arası kart ayarlanan sıklıkta değişiyor (bir gün boyunca ≥ 8 farklı kart)
- [ ] iOS 17+: küçük boyutta "Göster" anlamı açıyor; "Mini sınav" varyantında şıklar çalışıyor
- [ ] iOS: widget'a dokunmak `dailume://word/<id>` ile kelime kartını açıyor (widgetURL) — çalışmazsa Bugün ekranında "Widget'taki kelime" kartı görünüyor
- [ ] Koyu modda widget renkleri okunur
- [ ] Widget'ta görülen kelimeler sonraki açılışta word_seen olarak işleniyor (Ayarlar > Widget > "Widget ana ekranımda" açık)

## Bildirimler (Faz 5)
- [ ] Sessiz saatlerde (varsayılan 22:30–08:00) hiç bildirim gelmiyor
- [ ] Günlük sayı ayarı (0–12) planı değiştiriyor; Ayarlar > Bildirimler'de planlanan sayı görünüyor
- [ ] Mini sınav bildiriminde iki buton; uygulama açılmadan cevap veriliyor ve sonuç bildirimi geliyor
- [ ] Kelime bildirimine dokununca kelime kartı, tekrar bildirimine dokununca tekrar oturumu açılıyor
- [ ] Aynı kelime aynı gün iki kez bildirilmiyor
- [ ] 3 gün açılmazsa günde 1 bildirime düşüyor

## Genel
- [ ] Açık ve koyu modda tüm ekranlar
- [ ] Büyük yazı boyutu + sistem Dinamik Yazı en büyükte düzen bozulmuyor
- [ ] VoiceOver ile Bugün, kelime kartı ve oyunlar kullanılabiliyor
- [ ] Uçak modunda tüm özellikler çalışıyor (çevrimdışı öncelikli)
- [ ] Soğuk açılış < 2 sn (Faz 7)
