# Tur kampus 3D Universitas Malikussaleh

Website perkenalan kampus dengan tur 3D. Kebutuhan produk ada di [PRD.md](PRD.md), keputusan teknis di [TECH.md](TECH.md).

```bash
npm install
npm run dev        # http://localhost:3100
npm run check      # tes data kampus & tabrakan
npm run build      # situs statis di folder out/
```

Konten (gedung, rute tur, prodi) ada di `data/campus.ts`; akreditasi dan daya tampung prodi di `data/prodi.ts`. Bentuk gedung dan jalan kedua kampus berasal dari OpenStreetMap (`data/osm.ts`, `data/osm-reuleut.ts`, © kontributor OpenStreetMap, ODbL); perbarui dengan:

```bash
python scripts/import-osm.py bukit-indah   # atau: reuleut
```

Kontur tanah berasal dari SRTM 30 m lewat OpenTopoData (`data/elevation.ts`, `data/elevation-reuleut.ts`); perbarui dengan `python scripts/import-elevation.py bukit-indah` atau `reuleut`.

Berita ditulis manual di `data/berita.ts` (yang terbaru paling atas); fotonya, juga foto gedung, berasal dari unimal.ac.id dan news.unimal.ac.id. Video panorama beranda dirender di Blender dari data yang sama (`scripts/render-maket.py`) dan disunting di FilmCraft; langkahnya ada di TECH.md §7.4.

Akreditasi mengikuti daftar resmi unimal.ac.id per 21 Desember 2026. Jam layanan dan uraian singkat tiap prodi belum resmi; verifikasi dengan humas sebelum rilis.
