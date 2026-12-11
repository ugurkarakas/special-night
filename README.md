# special night 💍

Harflerden oluşan bir pırlanta yüzük. Önce halka aşağıdan yukarı kendini çiziyor, ardından tırnaklar yükseliyor ve pırlanta uçtan dolarak tamamlanıyor. Sonra yüzük parıltılar, yörünge çizgileri ve zemindeki yansımasıyla birlikte dönmeye başlıyor. Her şey tarayıcıda canlı olarak `<canvas>` üzerine çiziliyor; video ya da görsel dosyası kullanılmıyor.

- Ekrana tıklayınca ya da `R` / boşluk tuşuna basınca animasyon baştan başlıyor.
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
