export const shopItems = [
  { id: 'entari', name: 'Nakışlı entari', price: 20, currency: 'H', culture: 'İşlemecilik', description: 'İşleme, kumaş yüzeyinin ipliklerle süslenmesidir.', character: 'asli' },
  { id: 'kaftan', name: 'Kaftan', price: 20, currency: 'S', culture: 'Giyim', description: 'Kaftan, geleneksel giyim kültürünün uzun üst giysilerindendir.', character: 'kerem' },
  { id: 'saz', name: 'Sazın ceviz görünümü', price: 15, currency: 'S', culture: 'Bağlama', description: 'Kerem’in üzerindeki mevcut sazın görünümünü değiştirir. Bağlama, âşıklık geleneğinde sözlü anlatı ve müziği buluşturur.', character: 'kerem' },
  { id: 'cevre', name: 'İşlemeli çevre', price: 10, currency: 'H', culture: 'Nakış', description: 'Çevre: işlemeli mendil veya örtü.', character: 'both' },
  { id: 'kilim', name: 'Kilim deseni', price: 15, currency: 'H', culture: 'Dokuma', description: 'Kilim, motiflerle kültürel belleği taşıyan bir dokumadır.', character: 'both' },
  { id: 'frame', name: 'Tezhipli çerçeve', price: 20, currency: 'H', culture: 'Tezhip', description: 'Tezhip, kitap bezeme sanatları arasında yer alır.', character: 'both' },
] as const;
