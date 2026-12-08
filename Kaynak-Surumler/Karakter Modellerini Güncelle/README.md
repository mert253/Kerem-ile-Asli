# Kerem ile Aslı — Kül ve Deyiş

React 19, Vite, TypeScript, Tailwind v4, Three.js, React Three Fiber, Drei
ve Zustand ile tarayıcıda çalışan prosedürel 3D halk edebiyatı oyunu.
Mevcut React 19 kurulumu korunmuştur. Sunucu veya kullanıcı hesabı yoktur.

## Görevlerin devamına nasıl gidilir?

**Devam Et → Fidan görevi tamamlandı → Rotaya Devam Et.**

Önceki sürümde fidan görevinde kalan kayıtlar otomatik tanınır; yeni oyun
açmak gerekmez. Açılış tamamlanmadıysa önce üç fidan hedefini bitir.
Haritada altın sütuna yürü, 4,5 metre içinde E / Etkileş kullan.
Her sahnenin bütün zorunlu hedefleri tamamlanınca bulmaca, seçim ve sahne
özeti üzerinden sonraki sahne açılır. Sahne içi ilerleme kayıtlıdır.

| Aslı — 6 sahne | Kerem — 6 sahne |
| --- | --- |
| Zengi bahçesi | Rüyadan gerçeğe |
| Keşişin kararı | Sarayda verilen söz |
| Gurbet yolları | Sofu ile arayış, Laleli Dağı ve Hızır |
| Kayseri ve Hasene Hanım | Kayseri, zindan ve Hasene Hanım |
| Halep ve düğün | Halep Paşası ve vuslat |
| Büyülü elbise ve final | Büyülü elbise ve final |

İki rota da final seçimine, **Sazın sahibi** ortak kapanışına ve sonuç
ekranına bağlanır. Geleneksel son her zaman açıktır ve başarısızlık değildir.
Alternatif kavuşma 30 toplam Hikmet ve tamamlanan final bulmacası gerektirir;
oyuna özgü kurgu olduğu açıkça yazılır. 30 toplam Sevda sözsüz sazlı epilogu açar.
Hiçbir sahnede zarar/ölüm görüntüsü veya oynanabilir diş olayı yoktur.
Zindan ve final kararan ekranla anlatılır.

## Kaynak ve metin sadakati

Kullanıcının gönderdiği **“Kül ve Deyiş — Kerem ile Aslı — Ayrıntılı oyun
senaryosu ve olay örgüsü”** DOCX dosyasının tamamı okunarak aktarılmıştır.
Temel kaynak, belgede belirtildiği gibi MEB 10. sınıf Türk Dili ve
Edebiyatı s. 192–194 temelli uyarlamadır.

- `src/data/storyText.ts`: On iki sahnenin özgün konuşmaları, iç sesleri ve
  ortak kapanış kelimesi kelimesine veri olarak tutulur.
- `src/data/routes.ts`: Sahne sırası, kaynak olay geçişleri, mekânlar,
  fiziksel görev noktaları, A/B seçimleri, ödüller ve ek bilgi eşikleri.
- `src/data/puzzles.ts`: Ad/kavram eşleştirme, olay/durak sıralama, bade,
  Hasene Hanım, şiir/hece soruları, ritim ve altı düğümlü finaller.
- `src/data/glossary.ts`: Temel kartlar ve hikâyeyle ilişkili açıklamalar.
- `src/data/shop.ts`: Belgedeki altı ürünün fiyatları ve kültür kartları.
- `src/data/dialogues.ts`: Önceki ortak açılış ve yedi bölgenin koordinatları.
- `src/data/tuning.ts`: Hareket parametreleri.

Ek sorulardaki yanlış şıklar ve kavram tanımları eğitsel arayüz verisidir,
yeni hikâye olayı veya kahraman konuşması değildir. Yanlış cevapta açıklama
ve sınırsız ücretsiz tekrar vardır. Son testte ise ilk cevap ölçülür.

## Çalıştırma ve kontroller

`pnpm install`, `pnpm dev`. Figma Make ortamında geliştirme sunucusu zaten
çalışır. Tip kontrolü: `pnpm exec tsc --noEmit`. Üretim: `pnpm build`.

- WASD / yön tuşları: yürü; Shift: koş; C/Ctrl: yavaş yürü; Space: zıpla.
- Fare: bakış; ilk tık pointer lock; ESC fareyi serbest bırakır.
- E: etkileş; Q: hedefe bak; F: görev vurgusu (10 saniye bekleme).
- M: harita; Tab: görevler ve rotanın devamı; K: sandık; B: heybe.
- V: birinci/üçüncü şahıs; P/ESC: duraklat.
- Dokunma: sol joystick, sağ sürükleme alanı ve büyük eylem düğmeleri.
- Gamepad: sol/sağ çubuk hareket/bakış; A zıpla; X etkileş; Y kamera;
  LB/RB koş; Start duraklat; Select harita; D-pad yukarı/aşağı günlük/sandık.
  Pencerelerde D-pad odak taşır, A odaktaki düğmeyi seçer.
- Diyaloglar Enter/Space veya düğmeyle ilerler. Bulmacalar tek tık/dokunmayla,
  ayrıca Tab ve Enter ile kullanılabilir; sürükle-bırak gerekmez.

## Oyun, kayıt ve ödüller

`src/core/store.ts`, tek yönlü ve korumalı görev durum makinesidir.
`src/quest/questEngine.ts`, fiziksel yakınlığı doğrular. Puanlar görev/oynanış
kimliğiyle bir kez verilir. Bakiye ile toplam kazanılan puan ayrıdır;
mağaza harcamak final hakkını düşürmez.

`kerem-asli-v1` anahtarı korunmuştur. Eski yerel bahçe koordinatları yeni
İsfahan merkezine taşınır; kayıtlı fidan ilerlemesi kaybolmaz. Tüm depolama
erişimleri try/catch içindedir. Konum beş saniyede bir, görev durumları her
değişimde kaydedilir. Diyalog ve sahne evresi yeniden yüklemede korunur;
tamamlanmamış bulmaca yeniden açılır, ödülü ikinci kez verilmez.

Kalıcı koleksiyon, satın alınan ürünler, biten rotalar ve Aslı’nın mendil/haber
seçimi saklanır. Diğer rotaya geçerken tüm önceki puanlar aktarılmaz;
belgedeki öneriye göre 10 Hikmet ve 10 Sevda başlangıç bonusu verilir.
Rota tamamlama +10/+10, iki rotayı ilk kez tamamlama ayrıca +15/+15 verir.
Veriler yalnızca bu tarayıcıdadır; araştırma veya sunucu kaydı gönderilmez.

## Dünya ve arayüz

Yedi bölge global koordinatlarda, ortak arazi üzerinde bulunur; yakın bölge
modelleri mesafeye göre eklenip kaldırılır. Görevler sahne içinde farklı
noktalara yürümeyi gerektirir. Sahneler arasında ve çok uzak ardışık görevlerde
senaryoya bağlı Yolculuk Geçişi vardır; haritada serbest hızlı seyahat yoktur.
Laleli’de kar, Halep/Kayseri’de tezgâhlar, temel takipçi ve sembolik kültür
nesneleri prosedüreldir. Oyuncu keşif sırasında tek bölgeye kilitlenmez:
yaklaşık 2,30 × 1,54 km dünya sınırları içinde bölgeler arasında yürüyebilir.
Görev sırası değişmez ve henüz aktif olmayan hedefler uzaktan tamamlanamaz.

### Prosedürel dünya, karakter modelleri ve görsel referanslar

Önceki fotoğraf panoları kaldırılmıştır. Gökyüzü, bina, diğer yan karakterler,
eşya, ağaç, kaya ve zemin kodla üretilir. Kullanıcının ayrı istekleriyle Aslı,
İsfahan Şahı, Sofu, Kerem, Keşiş, Hızır/derviş, Aslı’nın annesi ve Halep Paşası
GLB olarak eklenmiştir.
Yüklenen görseller `public/environments/` altında yalnızca korunmuş
referanslardır; dünya bunları yüklemez ve bunlar olmadan da çalışır.
`src/world/sceneDesign.ts` yalnızca mevcut bölge ve hedefe bakarak görünümü
seçer. Hikâye metinleri, görev sırası, ödüller ve kayıt anahtarı korunur.
Görevlerin fiziksel koordinatları `roomLayout.ts` üzerinden ilgili odalara,
üst katlara ve dağdaki sığınağa bağlanır; yeni olay veya görev eklenmez.

**Yalnız Aslı’nın modeli:** Drive’da paylaşılan özgün GLB, değiştirilmeden
`public/models/asli.glb` olarak projeye alınmıştır (72.962.444 bayt).
Üç dokusu dosyaya gömülüdür; oyunda Drive bağlantısı veya oturum açma gerekmez.
`AsliModel.tsx` modeli 1,72 metreye orantılı ölçekler ve tabanını yere hizalar;
özgün geometri, malzemeler ve dokular yeniden renklendirilmez.
`uploaded-asli` varyantı yalnız Aslı oyuncusuna ve tam adı Aslı/Kara Sultan
olan karşılaşma karakterine verilir. Anne, Hasene Hanım, diğer kadın NPC’ler,
Kerem’in ve diğer karakterlerin modelleri Aslı modeliyle değiştirilmez.

Dosyada iskelet veya animasyon klibi yoktur; model mevcut kontrollerle hareket
eder fakat eklemli yürüyüş animasyonu içermez. Yaklaşık 70 MB ve 2,08 milyon
üçgen olduğundan ilk indirme/GPU maliyeti yüksektir; cihaz performansı
ölçülmemiştir. Aslı’ya özel yükleme/hata sınırları dünyanın kaybolmasını önler;
bu sırada geçici prosedürel görünüm ve durum metni gösterilir.
`scripts/verify-asli-model.ts`, dosyanın SHA-256 bütünlüğünü, gömülü dokuları,
kahramana özel bağlantıyı ve eski karakter geometri dosyasının değişmediğini
denetler. Hikâye, hareket fiziği, görevler ve yerel kayıt şeması korunur.

**Yalnız İsfahan Şahı:** İkinci Drive dosyası özgün baytları korunarak
`public/models/isfahan-shah.glb` olarak eklenmiştir (37.481.608 bayt,
yaklaşık 35,7 MiB, 941 bin üçgen). Üç dokusu gömülüdür; çalışma sırasında
Drive erişimi gerekmez. `ShahModel.tsx`, modeli 1,85 metreye ölçekleyip
tabanını yere hizalar; malzeme ve dokularını değiştirmez. Dosyada iskelet
ve animasyon klibi yoktur; eklemli animasyon eklendiği iddia edilmez.

`character-shah` kimliği, `isIsfahanShah()` ile sadece Kerem rotasının
İsfahan divan karşılaşmasındaki Şah görünümüne bağlanır. Şahın eşi,
keşiş, Sofu, Kayseri beyi ve Halep paşası bu modele dönüştürülmez.
Aslı yükleyicisi, Kerem/ortak NPC geometrileri ve oyuncu kontrolü aynıdır.
Yükleme/hata sınırı Şah’a özeldir; ilk indirme ve GPU maliyeti cihazdan cihaza
değişir ve manuel performans ölçümü yapılmamıştır.
`scripts/verify-shah-model.ts`, dosya bütünlüğünü, tek karşılaşma bağlantısını,
Aslı/Kerem kodlarının ve hikâye/görev/puan/kayıt dosyalarının değişmediğini sınar.

**Yalnız Sofu:** Üçüncü Drive modeli `public/models/sofu.glb` olarak özgün
baytlarıyla korunur (37.665.052 bayt, yaklaşık 35,9 MiB, 937 bin üçgen).
Üç dokusu gömülüdür; `SofuModel.tsx` malzemeleri değiştirmeden 1,78 metreye
orantılı ölçekler ve ayak tabanını zemine hizalar. Dosyada iskelet ve animasyon
klibi yoktur; mevcut yol arkadaşı hareketi sürer fakat eklemli yürüyüş yoktur.
Yükleme/hata sınırı sadece Sofu’yu etkiler; ilk indirme ve GPU maliyeti
cihaza bağlıdır, manuel performans ölçümü yapılmamıştır.

`character-sofu`, Kerem rotasındaki yol arkadaşına ve zaten senaryoda yer alan
üç karşılaşmadaki Sofu’ya bağlanır: Aslı’nın ilk Ahmet Mirza/Sofu görüşmesi,
Kerem’in ilk Sofu konuşması ve saraydaki divan. Ortak görüşmelerde Kerem
ve Şah’ın mevcut modelleri korunarak Sofu ayrı çizilir. Kerem rotasında
konuşmadaki sabit Sofu ile yürüyen takipçi aynı anda gösterilmez; karşılaşma
geçince takipçi görünümü devam eder. Aslı rotasının anne takipçisi Sofu’ya dönüşmez.
`scripts/verify-sofu-model.ts`, dosya bütünlüğünü, kimlik ayrımını, takipçi/
karşılaşma tekilliğini ve diğer model/hikâye/kayıt dosyalarının aynı kaldığını sınar.

**Önceki dört model, verilen bağlantı sırasıyla:**

| Karakter | Yerel özgün dosya | Bayt | Üçgen | Oyun boyu |
| --- | --- | ---: | ---: | ---: |
| Kerem | `public/models/kerem.glb` | 39.136.892 | 968.700 | 1,80 m |
| Keşiş | `public/models/priest.glb` | 41.540.452 | 1.111.810 | 1,80 m |
| Hızır (önceki dosya, korunuyor) | `public/models/hizir.glb` | 42.487.344 | 1.126.690 | 1,85 m |
| Halep Paşası | `public/models/halep-pasha.glb` | 49.548.532 | 1.307.004 | 1,85 m |

Her dosyanın üç dokusu gömülüdür. `UploadedCharacter.tsx`, bu dört model
için ortak fakat karaktere özel yükleme/hata sınırları kullanır; özgün
geometri, doku ve malzemeleri değiştirmez. Modeli orantılı ölçekleyip
zemine oturtur. Dosyaların hiçbirinde iskelet/animasyon klibi yoktur;
mevcut hareket ve kamera çalışır ama eklemli yürüyüş üretilmez.
İçe aktarılan modellerin malzemelerine eski prosedürel kıyafet/saz
renklendirmeleri uygulanmaz; mağaza, koleksiyon ve puan kayıtları aynıdır.
Bu yüksek poligonlu dosyalar için manuel cihaz/FPS testi yapılmamıştır.

`character-kerem` artık yalnız Kerem oyuncusu ve Aslı rotasının ilk
Ahmet Mirza/Sofu karşılaşmasındaki Kerem’dir. Diğer erkek NPC’ler yeni
`character-npc-male` kimliğini kullanır; bu kimlik son kullanıcı isteğiyle
genel erkek GLB’sine bağlanmıştır, Kerem’e dönüşmez;
oyuncu kontrol dosyası değiştirilmemiştir.
`questModelIdentity.ts`, Keşişi Zengi’deki aile konuşmasına ve zaten
Keşişin yer aldığı divan/Halep görevli konuşmalarına ayrı kişi olarak bağlar.
Şah ve Sofu modelleri bu gruplarda korunur. Paşa sadece Kerem’in Halep Paşası
görüşmesine bağlanır. Zindan görevlileri ve paşanın görevlisi bu karakterlere
dönüştürülmez. Yeni görev/diyalog eklenmez. Hızır ve anne için aşağıdaki son
istek, önceki görünüm eşleştirmesinin yerini alır.
`scripts/verify-four-models.ts`, sıra ve SHA-256 bütünlüğünü, gömülü
kaynakları, doğru kişi eşleştirmelerini, eski model yükleyicileri ile
hikâye/hareket/puan/yerel kayıt dosyalarının aynı kaldığını denetler.

**Aslı’nın annesi ve iki yerde kullanılan derviş:**

| Model | Özgün dosya | Bayt | Üçgen | Boy |
| --- | --- | ---: | ---: | ---: |
| Aslı’nın annesi | `public/models/asli-mother.glb` | 52.159.264 | 1.493.538 | 1,70 m |
| Derviş | `public/models/dervish.glb` | 52.639.684 | 1.495.330 | 1,85 m |

Kullanıcı ikinci modelin hem açılıştaki fidan veren ihtiyarda hem de Laleli’deki
Hızır/ak sakallı dervişte kullanılmasını onaylamıştır. `character-dervish` ve
`character-hizir` aynı `/models/dervish.glb` kaynağını kullanır; dosya bir kez
önbelleğe alınır. Önceki `hizir.glb` silinmez, fakat artık etkin görünüm değildir.
Bu ortak görünüm, hikâyeye yeni bir özdeşlik iddiası veya olay eklemez.

Anne modeli açılıştaki keşişin eşi/ayva fidanı, Zengi aile konuşması, Gurbet ve
Kayseri’deki anne konuşmaları, Kerem’in dişçi dükkânı ziyareti ve Aslı rotasının
mevcut anne takipçisine bağlanır. Şahın eşi, Hasene Hanım ve Aslı değişmez.
Anne konuşmada sabit çizilirken takipçi kopyası gizlenir; diğer hedefe geçince
takipçi devam eder. Sofu’nun takipçi davranışı korunur.

Her iki GLB özgün baytları, malzemeleri ve üç gömülü dokusuyla saklanır.
İskelet/animasyon klibi yoktur; eklemli yürüyüş eklenmemiştir. Yükleme ve hata
sınırları ortak yükleyicide karaktere özeldir; annenin geçici görünümü de kadın
modelidir. İlk yükleme/GPU maliyeti yüksektir, manuel FPS/cihaz testi yapılmamıştır.
`scripts/verify-mother-dervish.ts`, bu iki modelin bütünlüğünü, tüm anne
eşleştirmelerini, takipçi tekilliğini ve iki derviş görünümünü doğrular.

**Kerem’in annesi ve ortak âşık modeli:**

| Model | Özgün dosya | Bayt | Üçgen | Boy |
| --- | --- | ---: | ---: | ---: |
| Kerem’in annesi | `public/models/kerem-mother.glb` | 55.610.380 | 1.576.896 | 1,72 m |
| Âşık | `public/models/bard.glb` | 62.286.280 | 1.793.050 | 1,80 m |

İlk dosya yalnız iki rotanın ortak açılışındaki `apple` hedefinde, Şahın eşine
bağlanır. Aslı’nın annesi, Aslı, Hasene ve diğer kadınların modelleri değişmez.
Kullanıcının onayıyla ikinci dosya hem açılışın ilk sayfasındaki Âşık anlatıcı
portresinde hem İsfahan müzik/ozan odası ve Halep düğün alanında kullanılır.
Portre mevcut modalın içinde, ayrı ve durağan bir Canvas ile gösterilir;
metinler, sayfa sırası, geçişler ve atlama düğmeleri aynen korunur.
Saray ozanı açılış görevlerinden sonra, düğün ozanı Halep’in son iki sahnesinde
görünür. Bunlar yalnız görseldir; yeni görev, konuşma, ödül veya olay eklenmez.
Ortak GLTFLoader önbelleği aynı âşık kaynağını paylaşır; her görünüm ayrı
hiyerarşi kopyasıdır. Özgün geometri, malzeme ve üç gömülü doku değiştirilmez.
İki modelde de iskelet/animasyon klibi yoktur; saz çalma veya eklemli yürüyüş
animasyonu eklenmemiştir. Dosyalar büyüktür; indirme ve GPU maliyeti yüksektir.
Kayıtlar mevcut tarayıcı localStorage sistemindedir; sunucu eklenmemiştir.
`scripts/verify-kerem-mother-bard.ts` bütünlüğü, kimlik ayrımını ve yerleşimlerin
zeminde/duvar ve mobilyaların dışında olduğunu kontrol eder.
Manuel tarayıcı, cihaz veya FPS testi yapılmamıştır.

**Genel erkek NPC, köylü kız ve Hasene Hanım:**

| Model | Özgün dosya | Bayt | Üçgen | Boy |
| --- | --- | ---: | ---: | ---: |
| Erkek NPC | `public/models/generic-man.glb` | 32.007.848 | 787.812 | 1,78 m |
| Köylü kız | `public/models/village-girl.glb` | 32.888.552 | 797.600 | 1,65 m |
| Hasene Hanım | `public/models/hasene.glb` | 43.271.144 | 1.098.670 | 1,72 m |

İlk dosya kullanıcının izniyle genel erkek NPC kimliğinde kullanılır:
kervancı/yolcu ve isimsiz görevli görünümleri değişir, özel karakterler değişmez.
Köylü kız sadece Kerem rotası Gurbet sahnesindeki `cloth` konuşmasına;
Hasene sadece iki rotanın Kayseri sahnesindeki `hasene` konuşmalarına bağlanır.
Sorular bulmacası ayrı bir karaktere dönüştürülmez. İsimler, konuşmalar,
görev sırası/konumları, puanlar, sonlar ve yerel kayıt sistemi değişmemiştir.
Üç özgün GLB baytları ve üçer gömülü dokusuyla korunur. Ortak yükleyici
orantılı boylandırıp ayakları zemine oturtur; kadın rollerin yükleme/hata
görünümü de kadındır. Aynı erkek modelinin örnekleri kaynakları paylaşır,
her kare rastgele model seçilmez. Dosyalarda iskelet veya animasyon yoktur;
eklemli yürüyüş eklenmez. Büyük dosyaların indirme/GPU maliyeti yüksektir.
`scripts/verify-villagers-hasene.ts` bütünlüğü ve rol ayrımını doğrular;
manuel tarayıcı/FPS testi yapılmamıştır. Kayıtlar tarayıcı localStorage’ındadır.

| Görsel referansı | Prosedürel karşılığı |
| --- | --- |
| Havuzlu İran sarayı | Menü, İsfahan açılışı ve saray sözü |
| Bahçe çeşmesi | Zengi, çiçekler ve aile kararı sahneleri |
| Bozkır kervanı | Gurbet yolu ve kervan hedefleri |
| Taş kervansaray | Han hedefi ve Erzurum durağı |
| Anadolu çarşısı | Kayseri ve Halep çarşı hedefleri |
| Dağ yolu | Laleli Dağı ve Hızır bölgesi |
| Işıklı kâse | Kerem’in kâse/rüya hedefinde 3D kâse, kemer ve ışıklı parçacıklar |
| Çeşmeli avlu | Hasene Hanım, Halep Paşası ve son sahnenin çevresi |

Sarayın kubbesi, minareleri, kafes pencereleri, işlemeli taç kapısı ve orta
geçidi hacimli geometridir. İki yan kanat artık katı kutu değildir:
divan ve müzik odalarının ön/arka kapılarından girilebilir. Saray çevresinde
harita odası, depo, ahır ve dış merdivenle çıkılan Kerem’in odası bulunur.
Zengi’de keşişin iki katlı evi, köy evleri ve açık kameriye; Gurbet’te
revaklı han, yolcu konağı ve köylü kızların köyündeki ev modellenir.
Gurbet yoluna ayrıca (-100,-50) → (350,80) koridoru eklenmiştir.
Erzurum’da konak, avlu ve ayrı saz odası; Kayseri’de dişçi dükkânı,
keşişin üst katlı evi, pencere gözlemi, bey konağı/divan/Hasene odası ve
zindan girişi vardır. Halep’te tonozlu çarşı, kumaş tezgâhları, ozan köşkü,
paşa konağı, düğün meydanı ve iki katlı hazırlık odası bulunur.

Toplam 20 isimli oda/bina, 8 üst kat güzergâhı vardır. Üst kata çıkmak için
binanın sağ dış yanındaki taş merdiveni izleyip arka galeriden açık kapıya
gir. Odalardaki halılar, sedirler, yataklar, sandıklar ve işlevsel mekân
eşyaları stilize geometridir. Çevre halkasındaki uzak evler ve çarşı yan
cepheleri hâlâ dış görünüştür; bütün dünya binalarına girilebilir denmez.

`landform.ts` Laleli’yi sıfır kotundan 120 metreye yükseltir.
Arazi ağı, kıvrımlı patika, kar, düz kaya sığınağı terası, hedefler ve
oyuncu zemini aynı yükseklik kaynağını kullanır. Tepe bir dekor konisi değildir.
`terrain.ts` metre cinsinden taban yüksekliği olan duvar/döşeme çarpışmaları,
32 metrelik spatial hash, basamak yüzeyleri, tavan sınırı ve şişirilmiş
segment-kutu kamera kontrolünü paylaşır. Sabit zaman adımlı hareket,
küçük inişlerde yere temas, zıplama tamponu ve coyote time korunur.
Kamera yumuşatmadan sonra tekrar sınanır; üst kat döşemeleri de kamerayı keser.
Kayıt ve kurtarma yüksekliği korur; üst kattaki görev alttan tamamlanamaz.

`src/world/Asset.tsx` ortak `<Asset id="palace" position={[…]} />` katmanıdır.
30 kimlik (`interior` ve ayrı karakter kimlikleri dâhil) `assetCatalog.ts` içinde tiplidir. `AssetProvider` üzerinden
istenen kimliğe bir `.glb` bileşeni bağlanabilir; dünya yerleşimi, görev ve
kontrol kodu değiştirilmez. Değiştirilen model Y-yukarı, +Z-ön yönü ve metre
ölçeğine uymalı; değişen fiziksel ölçüler için çarpışmalar da güncellenmelidir.
`AssetInstances`, yoğun ağaç/kaya/ev gruplarını toplu çizer; bir kimliğin
modeli değiştirilirse bu grup da aynı sağlayıcıdan yeni modeli kullanır.

Her bölgenin dört yanında toplam 32 ağaç, kaya veya çevre binası bulunur
(yedi bölgede 224 öğe, instanced çizim). Orta ve uzak mesafe geometrileri
dünya koordinatlarına sabittir ve gerçek paralaks sağlar. Sabit dağ sıraları
uzak çevreyi tamamlar; kamera ile kayan fotoğraf ufku yoktur.
`Landscape.tsx` yedi bağlantılı bölge yolu ve aralardaki prosedürel bitki/kaya
alanlarını üretir; ana yolların çevresinde bitkisiz bir yürüyüş koridoru bırakılır.
Zemin tek renk levha yerine prosedürel tane dokusu ve bölgeye özel,
kenarları yumuşatılmış çimen/taş/kar renkleriyle kaplanır. Menü de aynı
çevre sistemini kullanır. Yolculuk genel planı için hedef bölge, oyuncu henüz
oraya varmasa da yüklenir. Çevre evlerinin çarpışmaları model yerleşimiyle
ortaktır. İsimli oda kabukları `roomParts()` ile hem görünümü hem fiziksel
duvar/döşeme sınırlarını üretir; merkezi dolaşım yolları mobilyadan arındırılmıştır.

Bölgelere özel ışık/sis rengi ve oyuncuyu izleyen güneş gölge odağı vardır.
Yolculukta genel plan, konuşma/iç ses/kartta hedefe dönük kamera kullanılır.
Bu paneller alt kısımda açılır; üstte dünya görünür kalır. ESC/odak tuzağı
korunmuştur; zindan, kar sahnesindeki diyalog ve final karartmaları değişmedi.
Hareketi azalt ayarında sinematik kamera geçişleri anlıktır.
Yeni katı bina çarpışmaları aynı mimari yerleşim verisinden türetilir.

`src/ui/RouteFlow.tsx`: Yolculuk, DialogueBox, iç ses, LiteratureCard,
SceneSummary, FinalChoice, kapanış, Results ve son test.
`src/minigames/PuzzleView.tsx`: eşleştirme, sıralama, soru ve ritim.
`src/ui/CollectionPanels.tsx`: sandık ve gerçek puanla yerel mağaza.
`src/ui/Dialog.tsx`: odak tuzağı, ESC ve odak iadesi.

Pusula gerçek hedef yönünü, üç boyutlu mesafesini ve yükseklik farkını gösterir.
Mini harita gerçek oda/bina ayak izlerini, dış merdivenleri ve dağ patikasını;
büyük harita bölge yarıçaplarını, bağlantıları, oyuncu ve aktif hedefi gösterir.
90 saniye ilerleme olmazsa yön ipucu; 180 saniyede hedef yakınında kurtarma
düğmesi açılır. Duraklat menüsündeki Takıldım bu sahnenin güvenli noktasına döner.
Arka plan müziği artık yedi bölgeye özel yedi farklı, hasret/kavuşamama duygulu
özgün sözsüz ezgiden oluşur. Tempolar 52–60 BPM’dir; bilinen sanatçı/türkü
kaydı değil, sentetik telli ve nefesli tınılarla üretilen düzenlemelerdir.
Nota/tempo verisi `src/data/regionMusic.json`, üretici
`scripts/render-region-music.py`, yerel MP3’ler `public/audio/regions/` içindedir.
Ana menüde İsfahan’ın ezgisi çalar. Oyun sırasında gerçek oyuncu konumu 750 ms
aralıkla izlenir; bölge sınırında 35 m histerezis gereksiz değişimi önler.
Aynı bölgenin parçası bittiğinde başa sarar; zamanlayıcı kontrolleri parçayı
yeniden başlatmaz. Bölge değişiminde önce ses yaklaşık 0,9 sn kısılır,
yeni ezgi baştan başlar ve yumuşakça açılır. İki parça üst üste bindirilmez.
Kullanıcı hareketiyle açılır, kapat/aç kaldığı yerden sürdürür; sekme
gizlenince duraklar. Hata olursa ilgisiz bölge müziğine geçmek yerine
Ayarlar’da hata gösterilir. Kaynak açıklaması ve konum/tempo listesi
`public/audio/CREDITS.md` ve Ayarlar’dadır. Önceki Kâtibim/Genç Osman dosyaları
korunur fakat artık etkin değildir. Ana/müzik/efekt seviyeleri bağımsızdır.
Rüzgâr, adım, görev ve kapanış efektleri mevcut Web Audio sistemiyle korunur.
Hikâye, görevler, modeller ve tarayıcıdaki yerel kayıtlar değiştirilmez.
`?debug=1` sahne, hedef, durum ve ödül sayısını gösterir.

## Doğrulama ve dürüst sınırlar

### Grafik ve prosedürel yürüyüş iyileştirmesi

**Fotogerçekçi menü arka planı:** `public/environments/menu-palace.png`,
bu proje için yapay zekâyla üretilmiş 1536×864 sinematik saray/bahçe görselidir;
gerçek bir tarihî mekânın belgesel fotoğrafı olduğu iddia edilmez.
Ana menü ve karakter seçiminde tam ekran gösterilir. Masaüstü ve mobil
kırpması ayrı, yazıların arkasında koyu koruyucu katmanlar vardır.
Görsel yerel dosyadır, geçici üretim URL’sine bağlı değildir. Yüklenemezse
görünür SVG yedeği ve açıklama gösterilir. Menüde gizli 3D dünya çizilmez;
oyuna girince mevcut etkileşimli 3D dünya açılır. Oyun sahneleri bir fotoğrafa
dönüştürülmemiştir. Hikâye, diyaloglar, karakterler ve kayıtlar korunur.
`scripts/verify-menu-backdrop.ts` görseli, kapsamı ve kaynak bütünlüğünü denetler.

`CharacterPresentation` tüm karakter Asset’lerini sarar. Aslı, Sofu ve Şah’ın
eski yükleyicileri, GLB baytları, dokular, paylaşılan geometri ve özgün
malzemeler değiştirilmez; örneğe özel malzeme kopyalarına GPU deformasyonu
eklenir. Kollar/bacaklar yaklaşık yükseklik ve genişlik bölgelerine göre
sallanır, gölge aynı deformasyonu kullanır. Adım evresi geçen zamana değil
gerçek dünya hareket mesafesine bağlıdır. Takipçi yerinde dururken yürümez;
ışınlanma büyük bir adım olarak sayılmaz. Dururken hafif nefes hareketi vardır.
Elbise/eteklerde salınım sınırlıdır. Bu bir otomatik anatomik rig veya motion
capture değildir; kapalı etek ve birleşik uzuvlarda gerçek eklem hareketinin
yerini tutmaz. Gerçekçi diz/dirsek animasyonu için iskeletli ve animasyon
klipli modeller gerekir. Hareketi azalt ayarı deformasyonu ve su hareketini
durdurur. Çarpışma, yerçekimi, merdiven ve kamera fiziği değişmemiştir.

Taş/ahşap/kumaş için üç küçük ortak prosedürel doku, dünya ölçeğinde yüzey
detayı, kabartı, daha yuvarlak kubbeler ve hafif pahlanmış kemerler eklenmiştir.
Çeşmede yansıma ortamı kullanan hareketli normal ve halka dalgaları vardır.
ACES renk eşleme, yerel üretilen yansıma ortamı, daha dar odaklı yumuşak
gölgeler, FXAA ve hafif bloom/vinyet kullanılır. Yeni harici varlık/servis yoktur.
Yüksek/Orta/Düşük çözünürlük ve efekt bütçeleri farklıdır; mobilde ağır
postprocessing/gölgeler kapalıdır. Bu değişiklikler AAA kalite veya belirli
FPS garantisi değildir; milyonlarca üçgenli kaynak modeller GPU’da pahalıdır.
Tarayıcıda uzun süreli oynanış/cihaz/FPS kabul testi yapılmamıştır.
Hikâye, görev sırası, diyaloglar, ödüller, sonlar, müzik ve localStorage
kayıtları korunur; yeni backend eklenmez.

`scripts/verify-quests.ts`, iki karakter × iki seçim yolu × iki final için
sekiz tam durum makinesi akışını doğrular. Bütün sahnelere/hedeflere,
konuşmalara, kayıt evrelerine ulaşılmasını; çift ödül engelini, final kilidini,
mağaza/toplam puan ayrımını ve eski kayıt göçünü denetler. Bir TypeScript
derlemesiyle CommonJS olarak geçici dizine alınıp Node ile çalıştırılabilir.
`SCENARIO_TEXT` verilirse çıkarılmış DOCX metniyle konuşmaları da karşılaştırır.
Bu testler, gerçek oyuncu hareketi veya cihaz performansı testi değildir.
`scripts/verify-scenery.ts`, dekor eşleştirmelerini, 30 Asset kimliğini,
dünya mimarisinde fotoğraf/model yükleyici olmamasını, görev noktalarının çarpışmalardan
uzak kalmasını, saray geçidini, 224 çevre öğesini ve deterministik kır
yerleşimini denetler. Gerçek çarpışma çözücüsünü kullanan kaba zemin-grid
aramasıyla yedi bölgeye ve bütün görev konumlarına ortak başlangıçtan
erişimi kabaca denetler; üst kata erişimi tek başına kanıtlamaz.
`scripts/verify-elevation.ts` gerçek çözücüyle her oda girişini ve merdiven →
arka galeri → üst oda → pencere güzergâhını 7,5 cm aralıklarla sınar;
120 m patika çıkışını, tavan boşluğunu, duvar/döşeme kamera kesmesini,
yüksekliğe duyarlı etkileşimi, kaydı ve görevlerin konum dışındaki alanlarının
değişmediğini denetler. Bunlar tarayıcıda manuel yürüme/zıplama kabul testi
veya cihaz performansı ölçümü değildir.

`needsReview`:
- Belgenin kendisinde puan dengeleri, süreler, ek görevler, tarihî kıyafetler
  ve akademik kartlar ekip/öğretmen incelemesine açık önerilerdir.
- Geleneksel ve alternatif son için belgede tam konuşma yazılmadığından,
  yalnızca açıkça belirtilen sonuçları aktaran kısa anlatıcı geçişi kullanılır.
  Yeni olay eklenmez.
- Mekânlar fotoğraflardan mimari özellikler alınarak stilize edilmiştir;
  birebir fotogrametri/replika veya tarihî mimari doğruluk iddiası yoktur.
  20 isimli oda/bina erişilebilir; arka plan evlerinin tamamı açık değildir.
  Ayrıntılı el/ayak IK’sı, takipçi için tam yol bulma ve sinematik yüz
  animasyonları yoktur. Dekoratif küçük eşyalarda ayrı çarpışma olmayabilir.
- Bazı gözlem nesneleri hâlâ sembolik işaretlerdir; rüya kâsesi dışında tam
  sinematik hafıza baloncukları ve yıldızlı anlatı alanı yoktur.
- Temel entari/kaftan/saz görünümleri değişir; dokuma/çerçeve ürünleri
  koleksiyon arayüzü süslemesidir. Tüm tarihî görseller ayrıca incelenmelidir.
- İsteğe bağlı atışma, tam saz özelleştirme, Âşığın Defteri, satın alınabilir
  ipuçları ve ayrı ön test bu teslimde eklenmemiştir.
- Oynanış süresi ölçülmemiştir; kesin 20 dakika veya cihaz FPS iddiası yoktur.
- Manuel mobil, erişilebilirlik ve fizik kabul testleri kapsamlı değildir.
