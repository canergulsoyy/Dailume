# İçerik ve ses lisansları (PLAN 4.1)

Her kaynak kullanılmadan önce lisans koşulları kontrol edilir ve buraya not edilir.
"Hakkında / Lisanslar" ekranı (`app/settings/about.tsx`) bu listeyle eşleşmelidir.

| Kaynak | Kullanım | Lisans | Durum |
| --- | --- | --- | --- |
| Pilot içerik (209 kelime, 45 cümle, 5 diyalog) | `data/*.csv`, `data/dialogs/*.yaml` | Proje içinde yazıldı (yapay zekâ taslağı) | **Taslak — insan kontrolü bekliyor** |
| New General Service List (NGSL) | Sıklık sırası / kelime seçimi (planlanan) | CC BY-SA 4.0 | Henüz kullanılmadı |
| Wiktionary | IPA kontrolü (planlanan) | CC BY-SA 4.0 | Henüz kullanılmadı |
| Tatoeba | Örnek cümle çiftleri (planlanan) | CC BY 2.0 FR | Henüz kullanılmadı; atıf zorunlu |
| Claude API (`content:enrich`) | Türkçe anlam / örnek taslakları | Anthropic ticari kullanım koşulları | İnsan kontrolü zorunlu |
| Google Cloud TTS (`content:audio`) | Kelime ve cümle sesleri | Sağlayıcı koşulları | **Ticari saklama/dağıtım izni doğrulanmalı** |
| Seslendirme sanatçıları | Diyalog sesleri (planlanan) | Sözleşme ile | — |

Notlar:
- Oxford 3000 gibi ticari listeler kopyalanmaz; seviye etiketlemesi elle yapılır.
- CC BY-SA içerik kullanılırsa türetilmiş içerik için paylaşım koşulları ayrıca değerlendirilmelidir.
