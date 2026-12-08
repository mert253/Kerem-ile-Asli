# Kerem ile Aslı — Birleşik sürüm 1.1.0

Üç kaynak klasör karşılaştırıldı. Orijinallerde hiçbir dosya değiştirilmedi veya silinmedi. 616 kaynak dosyasının SHA-256 değeri yeniden kontrol edildi; tamamı ilk envanterle aynı.

| Kaynak | Kaynak/varlık dosyası | Değerlendirme |
| --- | ---: | --- |
| Karakter Modellerini Güncelle | 289 | En gelişmiş arayüz, yürüyüş/zıplama, yükleyici ve grafik optimizasyonları; ana temel. |
| Geliştirilmiş Harita | 290 | Temelle 18 farklı dosya/yol; Windows dosya kopyalama düzeltmesi ve başlatıcı alındı. |
| Grafik Öncesi Yedek | 37 | Tam proje değil; eski kaynakların kısmi yedeği. Geriye götüren grafik/fizik sürümleri aktif kodun üzerine yazılmadı. |

Sayılar node_modules, dist ve .git hariçtir. İki tam sürümde görev/hikâye verileri ve tüm modeller, sesler, dokular aynıdır. Klasör adları yerine dosya içerikleri temel alınmıştır.

## Birleştirme ve ek düzeltmeler

- En ileri sürümün arayüz animasyonları, odak ve küçük ekran düzeltmeleri, model yükleyicileri, yürüyüş/koşma/zıplama ve iniş hareketleri korundu.
- Dünya çizim gruplama, kayan çözünürlük bütçesi, uzak nesne/gölge optimizasyonları korundu.
- Windows üzerinde mevcut dosyaların üzerine güvenilir varlık kopyalama eklendi.
- Yuvarlak havuzların kare çarpışma kutuları dairesel çarpışmalarla değiştirildi. Görünmez köşelere takılma ve aynı köşelerde kamera engeli giderildi.
- Üst kâseden havuza kesintisiz sekiz su akışı ve suyun düştüğü yerde köpük halkaları eklendi; damla ve yüzey animasyonları korundu.
- Sahne geçişi, yüksek konumda doğma, güvenli noktaya dönme ve uzun kare gecikmesinden sonra animasyon durumu sıfırlanıyor; sahte iniş/bacak sıçraması engelleniyor.
- Yeniden doğmada adım sesi, zıplama tamponu ve önceki fizik sayaçları temizleniyor.
- Bina/kaya altındaki baş çarpışması gerçek karakter boyunu kullanıyor; alçak tavanın içindeyken de yukarı hareket sınırlanıyor.
- İlk kullanıcı etkileşiminde ses motoru zaten çalışır durumdaysa müziğin başlamaması düzeltildi. Mevcut Toprağa Yazılı müziği korundu.
- Başlatıcı her açılışta güncel kodu derler; eksik bağımlılıkları yükler ve yalnızca yerel bilgisayarda servis açar.

## Arşivler

`surum-arsivi/gelistirilmis-harita.zip` ve `grafik-oncesi.zip`, ana temelden farklı dosyaların tam eski içeriklerini tutar. Ortak dosyalar ana projede zaten vardır. `birlesim-oncesi-temel-dosyalar.zip`, düzenlenen temel dosyaların orijinalleridir. `eski-dogrulamalar.zip`, eski sabit kaynak imzalarına bağlı testleri korur. `kaynak-envanteri.json` tüm kaynakların SHA-256 envanteridir; `orijinal-koruma.json` son kontrol sonucudur.

## Kontrol kapsamı

TypeScript kontrolü, üretim derlemesi ve `npm test` ile 16 doğrulama grubu çalıştırılır. Bina giriş/çıkışları, 8 üst kat, 33.040 hareket örneği, 120 metre dağ patikası, 8 hikâye dalı/final yolu, 228 hedef ziyareti, orijinal model bütünlükleri, su alanı ve animasyon regresyonları kapsanır.

Tarayıcıda ana menü, Aslı seçimi, açılış geçişi, 3B saray/bahçe, yürüyüş, duraklatma ve ayarlar kontrol edildi. Her sahnenin her olası oyuncu hareketi elle oynanmadı; bütün cihazlarda kusursuzluk iddiası yoktur. Kaynak kodda ayrı bir şelale nesnesi bulunmadığından su alanı düzeltmesi mevcut fıskiyeli havuzlara uygulanmıştır.
