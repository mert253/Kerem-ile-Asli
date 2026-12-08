# Kerem ile Aslı — Son sürüm 1.2.0

## Dosyalar

Tüm proje, önceki üç sürüm, indirilen ZIP arşivleri ve tam oyun senaryosu `Masaüstü/Kerem-ile-Asli` altında toplandı. Güncel proje `Oyun`, eski sürümler `Kaynak-Surumler`, orijinal ZIP dosyaları ve düzenleme öncesi yedek `Arsivler`, senaryo ve raporlar `Belgeler` içindedir.

**Başlat:** masaüstündeki `Kerem-ile-Asli` klasöründe `OYUNU BASLAT.cmd` dosyasına çift tıkla. Başlatıcı güncel kaynakları derleyip oyunu açar. Node.js ve npm gereklidir; mevcut bağımlılıklar taşınmıştır. Oyun terminali açık kalmalıdır.

Kaynak sürümlerdeki 616 dosyanın SHA-256 değeri taşıma sonrasında yeniden karşılaştırıldı; tamamı korunuyor. Windows'ta açık terminalin tuttuğu eski kök klasörler boş olarak kalabilir; dosyalar masaüstündedir.

## Hareketler

- Yürüme 2,8 m/s, koşma 5,8 m/s: insan ölçeğine uygun hızlar ve daha kısa durma mesafesi.
- Sabit 60 Hz hareket hesabı; düşük kare hızında daha geniş fizik telafisi.
- Yürüyüş/koşu arasında farklı basış süresi, diz/ayak bileği çözümü, ayak kaldırma ve karşı kol hareketi.
- Kısa basınca küçük, basılı tutunca yüksek zıplama; kenardan ayrılınca kısa tolerans ve iniş öncesi zıplama tamponu.
- İniş emilimi, duraklatmada hareketin donması, güvenli noktaya dönüşte doğru animasyon sıfırlaması.
- Harita sınırında yürüyormuş gibi bacak oynatma ve gece beklerken kendiliğinden yana yatma kaldırıldı.
- Dokunmatik zıplamada basılı tutma/bırakma/iptal desteği.
- Gerçek modellerde giysi görünümü ve çevre aksesuarı çalışıyor. Kerem'in modelindeki mevcut saz özelleştiriliyor; ikinci bir saz eklenmiyor. Yanlış karaktere giysi giydirme engelleniyor.

## Harita ve binalar

- Sarayın yan giriş kemerleri genişletildi; kemerlerin üstündeki gereksiz dikdörtgen boşluklar eğri taş dolguyla kapatıldı.
- Kubbe platformunun altında eksik kalan yan/arka destekler tamamlandı; kamera çarpışması aynı geometriyi kullanıyor.
- Köşk sütunları ve başlıkları tavana bitiştirildi; havada kalan birleşimler giderildi.
- 41 bina ayak izinde kesişim taraması yapıldı; kontrol edilen ayak izlerinde kesişim yok.
- Önceki sürümdeki yuvarlak havuz çarpışması ve kesintisiz su akışı düzeltmeleri korundu.

## Senaryoya göre tamamlananlar

Kaynak belge: `Belgeler/Kul_ve_Deyis_Tam_Oyun_Senaryosu.docx`. Belge gereksinim kaynağı olarak okundu; içindeki kodlama notları dosya sistemi talimatı olarak uygulanmadı.

- İsteğe bağlı altı soruluk ön test; son testle ayrı kaydedilen puan karşılaştırması.
- Sözcüklerle eşleşen hafıza sembolleri, elma geçişi, oturmuş sazlı anlatıcı görseli ve kapanış kimlik açıklaması.
- İsteğe bağlı Türkçe sesli okuma, ayrı konuşma sesi ayarı ve okunabilir altyazı; cihazın mevcut konuşma motoru kullanılır.
- İlk Aslı seçiminin sonraki sahnede somut ek konuşma veya ipucu etkisi.
- Yanlış eşleştirme/sıralama/bilgi yanıtında öğretici açıklama ve yeniden deneme.
- Görev nesnesi etkileşimi sonrası küçük resimli hatıra ve isteğe bağlı anlatım.
- Tekrar ücret almayan puanlı ipuçları; kazanılmış toplam puan ve harcanabilir bakiye ayrı.
- Âşığın Defteri: dört dize, tema seçimi, hece bilgisi ve kalıcı kayıt.
- Ustaların Meclisi: karşılık seçimi ve tek seferlik özel saz ödülü.
- Sazın ahşap, renk, süsleme ve kayış görünümünü değiştirme.
- On beş temel kartta tanım, hikâye bağlantısı, örnek ve kaynak alanları; yol/final ipucu kartlarında somut yardım.
- Özel elma hatırası, yerel oyun ezgilerini dinleme/çözümleme ve ek şehir atlası koleksiyonu.
- Kerem'in kültürel keşiflerinin sonraki Aslı rotasında hatıra açması.
- İki rota ve on beş kart tamamlanınca genişletilmiş anlatıcı hatırası.

Belgenin öneri olarak tanımladığı ek mekanikler ana hikâyeyi veya geleneksel finali ücret/puan kapısıyla kilitlemez.

## Doğrulama

- `npm run check`: başarılı; TypeScript, 23/23 doğrulama grubu (ilk bütünleşik tur) ve üretim derlemesi.
- Tüm son değişikliklerden sonra `npm test` **24/24** grup geçti. Son saz görünümü ve düşük kare hızı düzeltmeleri sonrası ayrıca TypeScript, gerçek kaynak model maskesi testi, 4 FPS/60 FPS animasyon faz testi ve son üretim derlemesi geçti.
- Senaryodaki 54 diyalog/iç ses satırı aynen doğrulandı; 8 tam hikâye dalı/final yolu ve 228 hedef ziyareti otomatik geçti.
- 19 girilebilir oda, 8 üst kat, 33.040 hareket örneği; yeni kemerler için 1.932 kapı giriş/çıkış örneği; 120 m dağ patikası kontrol edildi.
- Tarayıcıda 1280×720: ön test 5/6 sonuç ve kayıt, test atlama, iki karakter seçimi, hafıza sembolü etkileşimi, Kerem/Aslı model yükleme, yürüyüş, koşu, zıplama, saray geçidinden gidiş/dönüş, fidan alma/verme ve hatıra kartı açılması görüldü.
- Defterde dize değiştirme ve kayıt onayı görüldü. 844×390 yatay küçük ekran duraklatma menüsü kontrol edildi. Son konsol kontrolünde uygulama hatası yok.
- Three.js Clock ve Vite'ın gelecekte değişecek yapılandırma seçenekleri için bağımlılık uyarıları var; derleme ve sahne çalışıyor.

## Sınırlar

Taranmış karakterlere prosedürel hareket uygulanıyor; profesyonel hareket yakalama dosyaları eklenmedi. Uzun elbiselerde ayak teması yaklaşık çözümdür. Her sahne bütün cihazlarda elle baştan sona oynanmadı; donanıma göre FPS garantisi, bilimsel test geçerliği veya tam 20 dakikalık oynanış süresi iddiası yoktur. Sesli okumanın sesi ve kullanılabilirliği cihazın konuşma motoruna bağlıdır.
