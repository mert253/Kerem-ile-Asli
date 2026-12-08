# Alt görev: anlatı ve mimari düzeltmeler

## Anlatı

- Açılışta oturarak saz çalan stilize anlatıcı, kaynak metindeki sözcüklerin sırasına bağlı hafıza sembolleri, vurgulu sözcük, elma büyüme geçişi; mobilde de görünür. El ile hatıra seçimi ve atlama var.
- Ortak kapanışta elma/rüya/Zengi/kervan/Laleli/Hızır/Kayseri/Hasene/Halep hatıraları ve Âşık → Ahmet Mirza — Kerem etiketi. Kaynak kapanış metni aynen korundu.
- İsteğe bağlı sesli anlatım kullanıcı tıklamasıyla başlar, diyalog/ekran değişiminde durur. Ayrı konuşma sesi ayarını kullanır. Cihazın Türkçe sesi yoksa varsayılan sesle okuyabilir; Türkçe ses kalitesi tüm cihazlarda doğrulanmadı.
- İşletim sistemi ve oyun azaltılmış hareket ayarları anlatıcı el hareketini ve geçişleri kapatır; içerik metinle ve düğmelerle erişilebilir kalır.
- Aslı ilk sahne A seçimi sonraki sahnede ek aile konuşması; B seçimi olay sıralamasında iki ayrılışı ayıran Sofu ipucu açar.
- Yanlış quiz/eşleştirme/sıralama yanıtında öğretici açıklama ve ücretsiz tekrar; ücretli ipucu sistemi entegrasyonu; ritim desteği satın alımı vuruş penceresini genişletir.
- Ozanın Öğüdü ilk şiir sorusunda bir yanlış şık eler. Ustaların Meclisi, ortak değerlendirme ve karşılıklı Kader Aktarımı ekranları entegre edildi.
- Anlatıcının genişletilmiş hafızası iki rota ve 15 temel kart tamamlandığında kaynak/uyarlama karşılaştırmasını açar.

## Mimari

1. Yan saray odalarında 7.4m yüksekliğindeki dikdörtgen kapı boşluğu ile ~5m yüksekliğindeki kemer arasında kalan boşluk kapatıldı. Çizim düzgün, içbükey, sivri kemer eğrisini izleyen tek ekstrüzyondur; fizik aynı profilin dar dilimlerini kullanır. Görünür giriş açıklığı 3.4104m, kenar baş boşluğu en az2.835m. Sadece orta kapı kemeri genişletildi.
2. Ortadaki kubbe platformunun altındaki 8.775–11.85m aralığı üç ince kasnak duvarıyla desteklendi; yeni duvarlar kamera çarpışmasına da eklendi. Alt geçit kapanmadı.
3. Köşk kolon ve başlıkları5.7m yüksekliğinde tavan altına değiyor; tavan katmanı da ana çatıya değiyor. Kolon collider yüksekliği çizimle eşleştirildi.

## Çalıştırılmış doğrulamalar

- TypeScript kontrolü: çıkış0.
- verify-narrative: kaynak sıralı hatıralar, kapanış dizisi, iki gerçek seçim etkisi, açıklamalı tekrar ve doğru cevabı koruyan şık eleme.
- verify-architecture:1.932 kapsül giriş/ters çıkış örneği; yeni kubbe kasnağında gerçek kamera ışını; çatı/kolon temasları.
- verify-elevation:19 oda,8 üst kat,33.040 hareket örneği.
- verify-scenery ve verify-kerem-mother-bard: başarılı.
- SCENARIO_TEXT ile verify-quests:8 rota/seçim/final yolu,228 hedef ve54 belge diyalog/iç ses satırı. Hiçbir kaynak diyalog/iç ses değiştirilmedi.
-41 ana bina ayak izi (19 oda,16 arka cephe,6 köşk) koordinat taraması:0 kesişim. Bu sonuç her dekoratif nesnenin ekranda kusursuz göründüğü anlamına gelmez.

Tarayıcıdaki son bütünleşik görsel doğrulama ana ajan tarafından yapılmalıdır.
