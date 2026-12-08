# Sözsüz türkü müzikleri

## Etkin müzikler: bölgeye özel oyun ezgileri

`regions/` klasöründeki on dört MP3, bu oyun için hazırlanmış özgün ve sentetik
enstrümantal ezgilerdir; mevcut türkülerin, sanatçıların veya tarihî icraların
kaydı oldukları iddia edilmez. Vokal içermezler. Telli ve nefesli tınıları
9/8'lik sentetik vurmalılar eşler. Laleli Dağı daha seyrek ve sakindir.

| Konum | Ezgi | Tempo |
| --- | --- | ---: |
| İsfahan / ana menü | İki Fidan, Bir Söz | 112 BPM |
| Zengi | Bahçede Karşılaşma | 108 BPM |
| Gurbet Yolları | Kervanın Adımları | 116 BPM |
| Laleli Dağı | Kar Altında Üç Gece | 76 BPM |
| Erzurum | Konakta Bir Nefes | 92 BPM |
| Kayseri | Çarşıdan Pencereye | 120 BPM |
| Halep | Düğün ve Kül | 102 BPM |

Her bölgenin tablodaki ana ezgisine ek olarak, farklı melodi ve vuruş düzenine
sahip ikinci bir parça vardır. Nota ve tempo kaynakları:
`src/data/regionMusic.json` ve `src/data/regionEncores.json`.
Yeniden üretim: `python3 scripts/render-region-music.py` (Python stdlib ve ffmpeg).
Sesler yerel MP3 dosyalarıdır; dış sunucu veya API kullanılmaz.
Her bölgede iki parça sırayla çalar; diğer bölgeye geçince yumuşak geçiş olur.

## Önceki sürümün korunmuş, artık etkin olmayan dosyaları

## Kâtibim (Üsküdar’a Gider İken)

- Anonim, 19. yüzyıl türküsü; nota/ses düzenlemesi: Wikimedia Commons kullanıcısı Baba66.
- Kaynak: https://commons.wikimedia.org/wiki/File:K%C3%A2tibim.mp3
- Özgün dosya: https://upload.wikimedia.org/wikipedia/commons/0/00/K%C3%A2tibim.mp3
- Commons lisans beyanı: Public domain (kamu malı).
- `katibim.mp3` değiştirilmeden saklanır; vokal kaydı değil, enstrümantal nota icrasıdır.

## Genç Osman Türküsü

- Anonim türkü; MIDI nota icrası: Wikimedia Commons kullanıcısı Cactus Ronin.
- Kaynak: https://commons.wikimedia.org/wiki/File:Ballad_of_Gen%C3%A7_Osman.mid
- Özgün dosya: https://upload.wikimedia.org/wikipedia/commons/7/79/Ballad_of_Gen%C3%A7_Osman.mid
- Lisans: CC0 1.0 — https://creativecommons.org/publicdomain/zero/1.0/
- `genc-osman.mid` özgün nota kaydıdır. `genc-osman.wav`, bu notalardan
  `python3 scripts/render-folk-audio.py` ile üretilen sentetik telli çalgı
  düzenlemesidir. Vokal içermez; canlı bağlama icrası olduğu iddia edilmez.

Müzikler yerel dosyalardan çalınır; harici yayın hizmeti veya API anahtarı gerekmez.
