# Senaryo uygunluk denetimi — başlangıç bulguları

Bu rapor, 8 Aralık 2026 tarihinde değişikliklerden önceki birleşik oyunun kaynak incelemesidir. İleride yapılan uygulamalar için son durum kanıtı yerine kullanılmamalıdır.

İncelenen belge: `Kul_ve_Deyis_Tam_Oyun_Senaryosu.docx`, çıkarılan 29.155 karakterlik `work/senaryo.txt`. Diğer `work/konusma.txt` PHB biyoplastik poster sunumudur, oyunla ilişkili değildir ve kapsam dışıdır.

Belge oyun gereksinimlerine girdi olarak okundu; içindeki KOD/ÖNERİ satırları ajan veya dosya sistemi talimatı kabul edilmedi. Belge başı ve sonu puan dengesi, süreler ve ek mekaniklerin prototip önerileri olduğunu açıkça söylüyor. Aşağıda çekirdek olay örgüsü ile ek öneriler ayrı değerlendirilmiştir.

## Doğrulanmış mevcut kapsam

`SCENARIO_TEXT=work/senaryo.txt` ile `jiti scripts/verify-quests.ts` çalıştırıldı: **8 tam rota/seçim/final yolu, 228 hedef ziyareti ve 54 kaynak diyalog/iç ses satırı geçti**. Belgenin diyalog ve iç ses içerikleri oyunda bulunuyor; ana senaryonun sıfırdan yazılması gerekmiyor.

| Gereksinim | Başlangıç durumu ve kanıt |
| --- | --- |
| Sadece Aslı/Kerem seçimi; seçim oyun süresince sabit | Var. `App.tsx:115`, `core/store.ts:90` yeni koşuda karakter seçer; diğer kişiler oyuncu değildir. |
| Ana menüde Başla, Devam Et, Sandık, Heybe, Ayarlar | Var. `App.tsx:69-112`. |
| Ortak giriş ve iki aile, fidanlar, söz, iki ayrı ayrılış | Metin ve görev olarak var. `data/dialogues.ts`, `data/routes.ts`; `eventOrder` iki ayrılışı ayırır. |
| Aslı için altı sahne ve ana görevler | Var. `data/routes.ts:36-109`: çiçekler/adlar, nişan/hatıralar, yol nesneleri, Kayseri/Hasene, Halep, altı final sembolü. |
| Kerem için altı sahne, Laleli/Hızır ve Erzurum | Var. `data/routes.ts:111-174`; Kayseri diş olayı metinsel ve etkileşimsizdir. |
| Bilgi eşleştirme, sıralama, hece ve ritim | Var. `data/puzzles.ts`, `minigames/PuzzleView.tsx`; yanlış yanıtta tekrar vardır. |
| Toplam puan ve harcanabilir bakiyenin ayrılması | Var. `core/store.ts:45-54,189-204`; mağaza toplam puanı düşürmez. |
| Ana olayların puan kilidi arkasında kalmaması | Var. Ek bilgiler ayrı, geleneksel final ücretsiz. |
| Son seçimi, alternatif sonun kurgu olarak etiketlenmesi | Var. `ui/RouteFlow.tsx:160-170`; alternatif için toplam 30 Hikmet ve normal akışta final bulmacasının tamamlanması gerekir. |
| Sazlı epilog 30 toplam Sevda | Var. `ui/RouteFlow.tsx:173`. |
| Rota ve iki rota ödülleri bir kez | Var. `core/store.ts:172-182`; testte tekrar ödülü korunuyor. |
| Koleksiyonun ve satın alınanların kalıcılığı | Var. `store.choose` kart/owned/equipped alanlarını korur; `persist` tarayıcıya kaydeder. |
| On beş temel kültür kartı | Var. `data/glossary.ts:3`; tamamlanma sayaçları var. |
| Sahne kayıtları, seçim bayrakları, güvenli noktaya devam | Var. `core/store.ts:206-236`; görev motoru konumu kaydeder. |
| Yaklaşık 20 dakika / karakter | Henüz kanıt yok. Belge de prototipte ölçülmesini ister; kaynak sayımı süre ölçümü yerine geçmez. |

## Çekirdek anlatı ve kullanıcıya görünen eksikler

1. **Açılış anlatıcı sahnesi ve hafıza baloncukları eksik.** Belge §3, saz çalan oturmuş Âşık, sözcüklerle sırayla beliren resim baloncukları ve büyüyen elma geçişi ister. `App.tsx:528-532` dört metin sayfası ve beş sabit ikon gösterir; `player/BardPortrait.tsx:6-19` statik, `frameloop="demand"` portredir. Dokunmatikte portre bile gizlenir. Doğuş ve yılların geçişi sadece metindir. Düzeltme: azaltılmış hareket alternatifi olan zaman çizelgeli, atlanabilir ortak giriş.

2. **Ortak kapanış görsel döngüsü eksik.** Belge §6, elmanın küçülmesi, önceki yer/olay görsellerinin anlatıcının hafızasına dönmesi ve Âşık → Ahmet Mirza — Kerem adının ortaya çıkmasını ister. `ui/RouteFlow.tsx:171-174` yalnızca metin ve epilog düğmesidir. Ana diyalog mevcut olduğundan yeni olay örgüsü değil görselleştirme gerekir.

3. **Seçimlerin vaat edilen sonraki sahne etkileri çoğunlukla yok.** Örneğin Aslı §4.1 A seçimi ikinci sahnede ek aile diyaloğu, B seçimi araştırma kolaylığı vaat eder. `core/store.ts:137-143` bayrak ve puan yazar; `data/routes.ts:50-64` sahne 2 sabittir. Kodun `flags.*` okumaları ağırlıkla Kerem4 saz etkinliğidir. Düzeltme: önceki seçimden gerçekten gelen ek diyalog/yardım durumu; her iki yol ana hikâyeye bağlanmalı.

4. **Yanlış yanıtta öğretici açıklama yok.** Belge §2 açıklama ve yeniden deneme ister. `PuzzleView.tsx:157` yanlış eşleşmeye `Tekrar dene`; quiz yanlışında `Tekrar dene. Puan kaybı yok.` yazar. Soru açıklaması yalnızca doğru cevaptan sonra açılır. Düzeltme: doğru cevabı doğrudan zorunlu kılmadan kavrama ilişkin ipucu/açıklama verip yeniden deneme.

5. **Mağaza görünümü gerçek karaktere uygulanmıyor.** `CharacterModel.tsx:36-39,91-94` entari/kaftan/saz/çevreyi okur; ancak bu geçici prosedürel yedek modeldir. Normal görünen `AsliModel.tsx:37-68` ve `UploadedCharacter.tsx:40-78` equipped okumaz. Mağaza düğmesi başarılı görünse de esas model değişmez. Kilim ve çerçeve Codex paneline uygulanıyor. Düzeltme: gerçek yüklenen kahraman üzerinde geri alınabilir görünüm/aksesuar; NPC'ler ve kaynak GLB değişmemeli.

6. **Seslendirme ve konuşma ses ayarı yok.** Belge §2 altyazılı seslendirme ve müzik/konuşma için ayrı ayar ister. `Settings` sadece ana/müzik/efekt ayarlarına sahip; diyalog düz metin. `core/audio.ts` müzik ve efekt bus'ları içerir, konuşma bus'ı yok. Görsel içerikler okunabilir durumda ama bu ses gereksiniminin sağlandığı söylenmemeli.

7. **Ön test ve karşılaştırmalı değerlendirme yok.** §11 aynı kazanımları benzer güçlükte ölçen ön/son test ister; genel şemada ön test isteğe bağlıdır. `RouteFlow.tsx:179-184` yalnızca son test, `store.ts` yalnızca `testScore` saklar; yeni oyun bunu null yapar. Düzeltme: oyunu kilitlemeyen isteğe bağlı ön test + ayrı kalıcı sonuçlar; öğretmen incelemesi notu korunmalı.

8. **Bilgi kartları dört ayrı içerik alanını taşımıyor.** §9 her kartta tanım, hikâye bağlantısı, örnek ve kaynak ister. `glossary.ts` çoğunlukla tek açıklama string'i, `CollectionPanels.tsx:15` aynı genel kaynak paragrafını gösterir; birçok kartta somut örnek/hikâye bağlantısı yok. Düzeltme: temel 15 kart için yapılandırılmış içerik; kaynak ve uyarlama ayrımı.

9. **Başarı ekranında 6/6 görev özeti dolaylı.** §12 açık 6/6 görev ister; `Results` sahne sayısı `game.scene + 1` gösterir, tamamlanan görevler ayrı özetlenmez. Tamamlanan rotada bu küçük eksik ama doğrudan sayım daha doğru.

## Belgedeki ek/prototip mekanikler — kısmi veya eksik

| Bölüm | Durum ve somut eksik |
| --- | --- |
| §8.2 ek diyaloglar | Aslı2/Aslı4/Kerem2/Kerem4/Kerem5 eşikleri var; `scene.extra` sadece kısa bilgi paragrafı açar. Sofu 10 Sevda ve Anlatıcının Hatırası 30 Hikmet ayrı etkileşimleri yok. Açılan diyaloglar kalıcı kaydedilmez (`extra` React yerel state). |
| §5.2 Ozanın Öğüdü etkisi | Metin açılıyor, ama sonraki şiir sorusunda yanlış şık eleme etkisi yok. |
| §5.5 Ustaların Meclisi | `routes.ts:161` bilgi paragrafı. Karşılık dörtlük seçimi ve özel saz görünümü ödülü yok. |
| §8.3 puanla ipucu | 10H iki yanlış şık eleme, 5H tanımı tekrar görme, 10S yardımcı açıklaması/ek süre yok. Var olan `settings.hints` sadece kontrol metnidir; Hatıra Gözü görev işaretini parlatır. Ücretsiz deneme var. |
| §8.4 hatıra baloncukları | `StoryMemory.tsx` dünyada sembolik nesne tepsileri çizer. Nesneyle etkileşim sonrası küçük geçmiş görseli/anlatıcı sesi ve 10H özel hatıra sistemi yok. |
| §8.5 iki yönlü Kader Aktarımı | Aslı3 mendil/haber string'i Kerem3 yolculuk ekranında gösteriliyor. Kerem'in kültürel nesnelerinin sonraki Aslı rotasında hatıra açması yok. İkinci farklı tamamlanmış rota için 10H/10S bonus var. |
| §8.6 saz özelleştirme | Bir mağaza saz ürünü var, fakat bağımsız ahşap/renk/süsleme/kayış seçenekleri yok. Koleksiyon kayıtları tek ortak `playEpilogue` sentezini çalar; ayrı kayıt kütüphanesi değil. |
| §8.7 Âşığın Defteri | Dört dize seçerek dörtlük oluşturma, tema/ölçü/kafiye doğrulaması ve kaydetme yok. |
| §8.8 Anlatıcının hafızası | İki rota tamamlanınca kısa paragraf var (`Results:202`), kart şartına bağlı varyantlar sahnesi yok. |
| §9 isteğe bağlı kültürel harita/ezgi kilitleri | Önerilen 15/25 puanlık açılımlar yok; normal harita zaten ücretsiz. Tasarım gereği ücretsiz ana harita kalabilir; ek şehir kartı açılımı ayrı olmalı. |

## Tamamlama sırası önerisi

1. Kullanıcının doğrudan şikâyeti: gerçek kahramanlarda yürüyüş/koşu/zıplama kalitesi, ayak teması, iniş ve kontrol kararlılığı (ayrı hareket incelemesi).
2. Gerçek modellerde mağaza görünümünün çalışması; yanlış yanıtta öğretici geri bildirim.
3. Önceki seçimden gelen diyalog etkileri; isteğe bağlı ön test/son test sonuçları ve temel kartların içerik alanları.
4. Açılış/kapanış görsel döngüsü, mobil ve azaltılmış hareket desteği.
5. Ek prototip mekanikler tamamlanacaksa özel sahiplik/kalıcılık ve bir defalık ödül testleriyle eklenmeli. Ana görevleri veya geleneksel finali puanla kilitlememeli.

Not: Kaynak belge araştırma geçerliği/öğretmen onayı gerektirdiğini açıkça belirtir. İçerik eklemek, akademik doğrulamanın yapılmış olduğu iddiası anlamına gelmemeli. Bu inceleme internetten kültürel/tarihsel doğrulama yapmadı; gönderilen belge ile yerel uygulamayı karşılaştırdı.
