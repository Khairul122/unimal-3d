# Tur kampus 3D Unimal

[English](README.md) · **Bahasa Indonesia**

[![Next.js 16.5](https://img.shields.io/badge/Next.js-16.5-000000?logo=nextdotjs)](https://nextjs.org)
[![React 19](https://img.shields.io/badge/React-19-149ECA?logo=react&logoColor=white)](https://react.dev)
[![three.js](https://img.shields.io/badge/three.js-0.187-000000?logo=threedotjs)](https://threejs.org)
[![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org)
[![Lisensi: MIT](https://img.shields.io/badge/Lisensi-MIT-0A7D3B)](LICENSE)

Situs interaktif untuk menjelajahi kedua kampus Universitas Malikussaleh (Unimal) di Aceh. Pengunjung bisa berjalan di Kampus Bukit Indah dan Kampus Reuleut dalam 3D, mencari gedung di peta 2D/3D, melihat rute, dan mengenal program studi sebelum datang. Semuanya berjalan di browser tanpa memasang aplikasi.

> [!NOTE]
> Ini proyek portofolio independen, bukan situs resmi Universitas Malikussaleh.

![Model 3D Kampus Bukit Indah dilihat dari udara](docs/images/banner.webp)

## Tangkapan layar

| Beranda | Tur 3D |
|---|---|
| ![Beranda dengan foto udara kampus](docs/images/home.webp) | ![Tur 3D di gerbang Kampus Reuleut](docs/images/tour.webp) |
| **Peta 3D** | **Rute** |
| ![Peta 3D Kampus Bukit Indah dengan lokasi bernomor](docs/images/map-3d.webp) | ![Rute jalan kaki dari gerbang Reuleut ke FKIP](docs/images/directions.webp) |

## Fitur

- **Tur 3D sudut pandang orang pertama** (`/tour`) dengan 48 lokasi bernama di dua kampus, tabrakan dengan gedung, kontur tanah, minimap, pencarian, dan rute terpandu 12 perhentian di tiap kampus.
- **Peta kampus** (`/peta`) yang tampil sebagai denah dari atas dan berubah menjadi 3D saat dimiringkan. Tersedia pencarian, kategori, tempat tersimpan, tautan yang bisa dibagikan, lokasi perangkat, alat ukur jarak, serta rute jalan kaki atau kendaraan lewat jalan kampus.
- **Program studi** (`/prodi`): 61 prodi di 7 fakultas beserta akreditasi dan daya tampung, dikelompokkan per fakultas, dengan pencarian serta saringan jenjang dan akreditasi.
- **Kunjungan** (`/kunjungan`): cara menuju tiap kampus dan formulir yang menyusun surat permohonan kunjungan. Tidak ada data yang dikirim ke server.
- **Berita** (`/berita`): sorotan dan arsip, masing-masing dengan tautan ke sumbernya.
- **Cadangan:** tanpa WebGL2 halaman tur mengarahkan pengunjung ke peta 2D, dan halaman konten tetap terbaca tanpa JavaScript.
- **Gerak yang bisa dikurangi:** animasi mengikuti pengaturan sistem pengunjung.

## Teknologi

| Bagian | Alat |
|---|---|
| Kerangka | Next.js 16 (App Router, ekspor statis), React 19, TypeScript |
| 3D | three.js, React Three Fiber, drei |
| Antarmuka | Tailwind CSS 4, Motion, Zustand |
| Model 3D | Blender 5.3, dibuat lewat skrip Python |
| Pengujian | Penguji bawaan Node.js |

Tidak ada backend, database, atau environment variable. Hasil build berupa berkas statis biasa.

## Memulai

Butuh [Node.js](https://nodejs.org) 24 atau lebih baru.

```bash
git clone https://github.com/Khairul122/unimal-3d.git
cd unimal-3d
npm install
npm run dev
```

Buka <http://localhost:3100>.

| Perintah | Kegunaan |
|---|---|
| `npm run dev` | Menjalankan server pengembangan di port 3100 |
| `npm run build` | Membangun situs statis ke folder `out/` |
| `npm run check` | Menguji data kampus, tabrakan, kontur, pohon, dan rute |
| `npm run typecheck` | Memeriksa tipe TypeScript |
| `npm run lint` | Menjalankan ESLint |

### Kendali tur

| Masukan | Aksi |
|---|---|
| `W` `A` `S` `D` atau tombol panah | Berjalan dan menoleh; tahan `Shift` untuk berlari |
| Seret | Melihat sekeliling |
| Klik atau ketuk tanah | Berjalan ke titik itu |
| Klik atau ketuk gedung | Membuka keterangannya |
| `/` dan `Esc` | Membuka pencarian, menutup panel |

## Struktur proyek

```text
app/          Halaman (App Router)
components/   Antarmuka: tour/, map/, home/, prodi/, berita/, kunjungan/
data/         Konten kampus, geometri OpenStreetMap, grid ketinggian
lib/          Fungsi murni: tabrakan, kontur, rute, kamera peta
scripts/      Impor data dan pembuatan model di Blender
assets/       Berkas antara untuk Blender, tidak ikut disajikan
public/       Gambar, video, tekstur, dan model 3D yang disajikan
```

Sebagian besar konten diubah di `data/campus.ts` (lokasi, rute tur, prodi), `data/prodi.ts` (akreditasi dan daya tampung), dan `data/berita.ts` (berita).

Kebutuhan produk ada di [PRD.md](PRD.md) dan rancangan teknis di [TECH.md](TECH.md).

## Membuat ulang model 3D

Hanya diperlukan setelah data gedung berubah. Butuh Python 3 dengan Pillow, serta Blender 5.3.

```bash
# Kampus Bukit Indah
node scripts/export-scene.ts bukit-indah
python scripts/paint-ground.py
blender -b --factory-startup -P scripts/tekstur.py   # pertama kali, atau saat tekstur berubah
blender -b --factory-startup -P scripts/render-maket.py -- cek .
blender -b --factory-startup -P scripts/render-maket.py -- glb public/models kampus.v6
```

Untuk Reuleut, ekspor dengan `node scripts/export-scene.ts reuleut` dan setel environment variable `KAMPUS=reuleut` untuk perintah lainnya. `cek` mencari bidang yang bertumpuk dan lubang. Setelah ekspor, perbarui nama berkasnya di `components/tour/model.ts`. Langkah lengkapnya ada di [TECH.md §7.3](TECH.md).

Bentuk dan warna gedung mengikuti foto serta video lapangan yang hanya dipakai sebagai acuan. Bagian tanpa foto adalah perkiraan; daftarnya ada di TECH.md §7.2.

## Deploy

Impor repositori ini di [Vercel](https://vercel.com/new) dan biarkan pengaturan bawaannya, atau unggah isi folder `out/` ke hosting statis mana pun.

Di Vercel, `vercel.json` memasang header keamanan dan memblokir pemindai celah yang umum. Hosting lain mengabaikan berkas itu, jadi salin header-nya ke konfigurasi server. Statistik pengunjung baru tercatat setelah Web Analytics diaktifkan di dashboard Vercel.

## Sumber data

| Data | Sumber |
|---|---|
| Gedung, jalan, dan area | © [kontributor OpenStreetMap](https://www.openstreetmap.org/copyright), ODbL |
| Kontur tanah | SRTM 30 m lewat [OpenTopoData](https://www.opentopodata.org) |
| Rute mobil ke kampus | [OSRM](https://project-osrm.org), berdasarkan OpenStreetMap |
| Foto kampus, berita, dan lambang | [unimal.ac.id](https://unimal.ac.id) dan [UnimalNews](https://news.unimal.ac.id) |

Akreditasi mengikuti daftar di unimal.ac.id per 21 Desember 2026. Jam layanan dan uraian singkat tiap prodi belum dikonfirmasi oleh universitas.

## Lisensi

Kode sumber dan model 3D buatan sendiri dirilis dengan [Lisensi MIT](LICENSE).

Lisensi itu tidak mencakup materi pihak lain di repositori ini:

- **Data OpenStreetMap** (`data/osm*.ts`, `data/kedatangan.ts`, dan geometri turunannya) tersedia dengan [Open Database License](https://opendatacommons.org/licenses/odbl/). Pertahankan atribusinya jika dipakai ulang.
- **Nama dan lambang universitas, foto kampus, serta isi berita** (`public/images/kampus/`, `public/images/berita/`, `public/images/lambang-unimal.png`, `assets/lambang.json`, `data/berita.ts`) adalah milik Universitas Malikussaleh atau pemiliknya masing-masing. Mintalah izin sebelum memakainya kembali.
