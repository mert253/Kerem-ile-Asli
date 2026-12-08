# Bağımsız bütünleşme incelemesi

Kapsam: güncel `core/store.ts`, `LearningSystems.tsx`, `CollectionPanels.tsx`, `RouteFlow.tsx`, `narrative.ts`, `PuzzleView.tsx` ve senaryo denetimi. Bu rapor okuma anındaki bulgulardır; kök ajana uygulama için gönderildi.

## Giderilmesi gereken bulgular

1. **Yanlış kahraman için kozmetik kullanımında yanıltıcı başarı.** Shop bütün shopItems girdilerini listeliyor ve item.character değerini kullanmıyor. Aslı ile Kaftan satın alıp Görünümü Kullan'a basılabilir, ancak gerçek model boya işlemi Aslı için sadece entari alanını okur. Karakter etiketini gösterip yanlış karakterde kullanım düğmesini devre dışı bırakmak gerekir; koleksiyona gelecekte kullanmak için satın alma kalabilir.

2. **Görev nesnesinden geçmiş görüntüsü/anlatımı açma eksik.** Senaryo 8.4 elma/saz/çevre nesnesiyle etkileşim sonrası küçük geçmiş görseli ve anlatım ister. Yeni CulturalCollection özel hatırası sadece statik sembol ve açıklama; görev nesnesi inceleme penceresi halen yalnız inspectionNotes metni ve Göreve Devam Et içeriyor. Mevcut incelemeye bir hatıra görseli ve NarrationControl eklenebilir.

3. **Karşılıklı Kader Aktarımı metni erken/yanlış karakterde gösteriliyor.** Notebook, sadece keremMemories.length koşuluyla, ilk Kerem oynanışında dahi sonraki Aslı rotasının açıldığını söylüyor. Aslı oynanışına koşullanmalı veya Kerem için gelecek zamana dönüştürülmeli.

4. **Yol/final ipucu kartlarının gerçek içeriği yok.** Kerem2 A seçimi Yol ipucu, Kerem5 A seçimi Final ipucu kartlarını verir; cardDetails/glossary girdileri olmadığı için Codex genel hatıra metnini gösterir. Bu iki kartta yolculuk sırası ve finaldeki altı kavram/geleneksel-alternatif ayrımı gibi somut yardım içeriği gerekir.

## İyi görünen mantık

- Mağaza/koleksiyon/ipucu alımları toplam kazanılan puanı azaltmıyor; kalan bakiye kontrol ediliyor.
- İpucu anahtarı koşu+karakter+sahne+hedef+soru+tür içeriyor ve tekrar ücret alınmıyor.
- Ustaların Meclisi ödülü doğru sahne/karakter/eşik ve tek seferlik meta ödül ile korunuyor.
- Yeni koşu koleksiyon, defter, saz görünümü ve kültürel nesne hatıralarını koruyor; başlangıç bakiyesi dokümandaki Kader Aktarımı kuralına uyuyor.
- Yeni kayıt alanları eksik eski kayıtta varsayılanla doluyor; defter/saz verisi normalleştiriliyor.
- Ön test son soruda skor güncellendikten sonraki düğmeyle kaydediliyor; doğrudan son sorunun doğru yanıtının kaybolduğu bir state hatası görülmedi.
- Yanlış bilgi sorusunda artık öğretici açıklama ve tekrar var; ana görevler puan kapısına bağlanmıyor.

Tam npm test tekrarlanmadı; diğer ajanın ve kök ajanın son bütün test turu bekleniyor. Bu rapor görsel doğrulama yerine geçmez.
