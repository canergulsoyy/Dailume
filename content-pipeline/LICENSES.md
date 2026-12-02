# İçerik ve ses lisansları (PLAN 4.1)

Her kaynak kullanılmadan önce lisans koşulları kontrol edilir ve buraya not edilir.
"Hakkında / Lisanslar" ekranı (`app/settings/about.tsx`) bu listeyle eşleşmelidir.

| Kaynak | Kullanım | Lisans | Durum |
| --- | --- | --- | --- |
| Proje içeriği (2.770 kelime, 45 cümle, 40 diyalog) | `data/*.csv`, `data/enrich/*.psv`, `data/skeleton.txt`, `data/dialogs/*.yaml` | Proje içinde yazıldı (yapay zekâ ile üretildi) | Onaylı — otomatik kalite kapısı (`content:autoapprove`), insan incelemesi yok (kullanıcı kararı, ADR 004) |
| New General Service List (NGSL) | Sıklık sırası / kelime seçimi (planlanan) | CC BY-SA 4.0 | Henüz kullanılmadı |
| Wiktionary | IPA kontrolü (planlanan) | CC BY-SA 4.0 | Henüz kullanılmadı |
| Tatoeba | Örnek cümle çiftleri (planlanan) | CC BY 2.0 FR | Henüz kullanılmadı; atıf zorunlu |
| Claude API (`content:enrich`) | Türkçe anlam / örnek taslakları | Anthropic ticari kullanım koşulları | Çıktılar otomatik kalite kapısından geçer; elle düzeltme `content:review` ile isteğe bağlı |
| Google Cloud TTS (`content:audio`) | Kelime ve cümle sesleri | Sağlayıcı koşulları | **Ticari saklama/dağıtım izni doğrulanmalı** |
| Seslendirme sanatçıları | Diyalog sesleri (planlanan) | Sözleşme ile | — |
| Oxford 3000 / 5000 (© OUP, `docs/sources/`) | **Yalnız iç referans**: A1/A2 kapsam boşluklarını görmek için karşılaştırıldı | Ticari liste | İçe aktarılmadı; liste, sıralama veya seviye etiketleri kopyalanmadı. PDF'ler depoya girmez (.gitignore) |

Notlar:
- Oxford 3000 gibi ticari listeler kopyalanmaz; seviye etiketlemesi elle yapılır. Boşluk analizi için referans
  olarak bakılabilir; eklenen kelimelerin seçimi, kategorisi ve seviyesi proje içinde belirlenir
  (data/skeleton.txt "Kapsam boşlukları" bölümü).
- CC BY-SA içerik kullanılırsa türetilmiş içerik için paylaşım koşulları ayrıca değerlendirilmelidir.
