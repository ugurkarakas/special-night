# special night 💍

Harflerden oluşan bir pırlanta yüzük. Önce halka aşağıdan yukarı kendini çiziyor, ardından tırnaklar yükseliyor ve pırlanta uçtan dolarak tamamlanıyor. Sonra yüzük parıltılar, yörünge çizgileri ve zemindeki yansımasıyla birlikte sağa sola hafifçe salınıyor (hiç yan dönüp incelmiyor). Her şey tarayıcıda canlı olarak `<canvas>` üzerine çiziliyor; video ya da görsel dosyası kullanılmıyor.

- Sayfa açılınca ortada **bir dokun, sevgilim** düğmesi çıkıyor. Dokununca müzik ve animasyon birlikte başlıyor (tarayıcılar sesi ancak bir dokunuştan sonra çalıyor). Baştan izlemek için sayfayı yenilemek yeterli (teklif sırasında yanlışlıkla dokunup baştan başlamasın diye ekrana dokunmak artık animasyonu sıfırlamıyor).
- Müzik (`public/music/love-story.mp3`), temposu yükseldiği an pırlantanın tamamlandığı ana (5. saniye) denk gelecek şekilde kırpıldı. O anda büyük parlama ve ekranda bir ışık patlaması oluyor. Animasyon müziğin saatine göre aktığı için ikisi kaymıyor.
- Yüzük tamamlanınca altında "Benimle evlenir misin?" yazıyor. Yüzük çizildikten 5 saniye sonra kendiliğinden kutlama başlıyor: yüzük harf harf kırmızıya dönüyor ve "seni seviyorum ♡" yazısından oluşmaya başlıyor, çevresindeki yörüngeler 26 dilde "seni seviyorum" yazılarına dönüşüyor (Latin, Kiril ve Yunan alfabeleri; harfleri birbirine bağlanan ya da iki hücre genişliğindeki yazılar harf ızgarasına sığmıyor), harflerden havai fişekler patlıyor ve soru yerine "Ebru ♡ Uğur" yazılıyor.
- Sol altta Paris saatiyle **yeni yıla geri sayım** var. Sayfa açıkken saat 00:00 olursa (31.12.2026 23:00 UTC) havai fişek gösterisi başlıyor. Prova için sayfayı `#gece-yarisi` ile aç (ör. `.../special-night/#gece-yarisi`): gece yarısı 15 saniye sonraya kurulur.
- Yüzük tamamlanınca altında "Benimle evlenir misin?" yazıyor. Sol altta Ebru & Uğur · 2027, Paris koordinatı ve Paris saatiyle canlı tarih/saat duruyor.
- Mobilde ve masaüstünde tam ekran çalışıyor; retina ekranları da destekliyor.

## Çalıştırma

```bash
npm install
npm run dev       # http://localhost:5173
npm run build     # dist/ klasörüne statik site
```

`main` dalına her push'ta `.github/workflows/deploy.yml` siteyi GitHub Pages'e yayınlıyor. Bunun için reponun **Settings → Pages → Source** ayarı **GitHub Actions** olmalı.

## Yapı

```
index.html              canvas + köşe bilgileri (t, rotation, glints, letters)
src/js/ring.js          yüzüğün 3B nokta bulutu: halka, 4 tırnak, 16 yüzeyli pırlanta,
                        yörüngeler; çizim sırası, dönüş ve ışıklandırma
src/js/renderer.js      noktaları harf hücrelerine yansıtma, parlaklığa göre harf seçimi,
                        yıldız parlamaları, zemin yansıması, glow
src/js/main.js          animasyon döngüsü ve HUD
src/scss/main.scss      sayfa ve HUD stilleri
```
