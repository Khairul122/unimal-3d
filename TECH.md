# TECH: Website tur kampus 3D Universitas Malikussaleh

> Status: draf v2 · 7 Desember 2026 (geometri Kampus Bukit Indah dari OpenStreetMap) · Pasangan dari [PRD.md](PRD.md)
> Nomor `US-xxx` dan `FR-x` merujuk ke PRD.

## 1. Prinsip

1. **Statis, tanpa backend.** Semua halaman di-build jadi HTML/JS/aset statis. Tidak ada server, database, atau CMS.
2. **Satu sumber data.** `data/campus.ts` dipakai oleh scene 3D, tabrakan, minimap, Mode 2D, pencarian, dan halaman konten.
3. **3D hanya di `/tour`.** Halaman konten tidak ikut mengunduh three.js.
4. **Dependensi seminimal mungkin.** Tambah library baru hanya jika tidak bisa ditulis dalam beberapa baris.

## 2. Stack

Versi dicek di npm per 7 Desember 2026; kunci lewat `package-lock.json`.

| Bagian | Pilihan | Versi | Alasan |
|---|---|---|---|
| Runtime | Node.js LTS | 24.x | Sudah terpasang; menjalankan file `.ts` langsung untuk test |
| Framework | Next.js (App Router, `output: 'export'`) | 16.5 | Halaman konten statis dan SEO-friendly, routing gratis, bisa di-host di mana saja |
| UI | React | 19.3 | Bawaan Next 16 |
| 3D | three.js | 0.187 | Standar WebGL |
| 3D di React | @react-three/fiber | 9.8 | Scene sebagai komponen React, kompatibel React 19 |
| Helper 3D | @react-three/drei | 10.7 | `useGLTF`, `KeyboardControls`, `Sky`, `PerformanceMonitor`, `useProgress` |
| State | zustand | 5.1 | Sudah jadi dependensi R3F; store kecil yang bisa dibaca dari dalam `useFrame` |
| Styling | Tailwind CSS | 4.3 | Token warna lewat `@theme`, tanpa file konfigurasi |
| Font | `next/font` (Poppins, font situs resmi unimal.ac.id) | bawaan | Self-host saat build, tanpa request ke Google saat runtime |
| Animasi | motion (Framer Motion) | 15.0 | Header, perpindahan halaman, dan gerak semua halaman konten. Mesinnya (`domMax`) dimuat terpisah |
| Kompresi model | Meshopt + tekstur WebP | – | Bawaan eksportir glTF Blender 5.3; tidak perlu alat tambahan (§7.3) |
| Pemodelan & render | Blender | 5.x | Gratis, bisa dijalankan dari skrip; merender maket dan video beranda (§7.4) |
| Penyunting video | FilmCraft | – | Menyambung dan mengoreksi warna video hero (§7.4) |

Sengaja tidak dipakai:
- **Physics engine (Rapier, cannon).** Pemain tidak melompat; tabrakan lingkaran-vs-poligon di bidang datar cukup (lihat §6.3), dan tinggi mata cukup dibaca dari grid tanah.
- **Library ikon.** Hanya ±6 ikon (pin, cari, 360, peta, bantuan, tutup); ditulis sebagai SVG inline di `components/Icon.tsx`.
- **Library animasi lain.** Gerak situs memakai Motion lewat `components/Motion.tsx`; tur memakai `maath/easing` (sudah ikut terpasang bersama drei).
- **CMS/database.** Konten jarang berubah; edit file data lalu deploy ulang.

Sebelum menulis kode Next.js, baca dokumentasi yang ikut terpasang di `node_modules/next/dist/docs/`; API Next 16 berbeda dari versi lama.

## 3. Struktur folder

```
unimal-3d/
├─ app/
│  ├─ layout.tsx            # header, font, metadata dasar
│  ├─ tour/page.tsx         # memuat <TourLoader/>, layar penuh tanpa footer (US-002…013)
│  └─ (site)/               # route group: halaman konten dengan footer
│     ├─ layout.tsx         # <main> + <Footer/>
│     ├─ page.tsx           # beranda (US-014)
│     ├─ peta/page.tsx      # peta & fasilitas (US-015)
│     ├─ prodi/page.tsx     # program studi (US-016)
│     ├─ berita/page.tsx    # sorotan, arsip, pengumuman (US-018)
│     ├─ berita/[slug]/page.tsx # satu berita; satu halaman statis per entri data/berita.ts
│     └─ kunjungan/page.tsx # kunjungan (US-017)
│  └─ globals.css           # Tailwind + token warna
├─ components/
│  ├─ Header.tsx            # transparan di atas sampul gelap (daftar `covered`), putih setelah digulir
│  ├─ Footer.tsx            # hitam: identitas kementerian dan universitas, alamat, layanan publik, atribusi
│  ├─ Tabs.tsx              # pilihan dengan latar yang bergeser
│  ├─ Fold.tsx              # isi yang membuka ke bawah; tetap ada di HTML
│  ├─ section.ts            # ukuran bagian dan judul, format tanggal dan telepon
│  ├─ prodi/                # Explorer (garis akreditasi + daftar yang bisa disaring), Quota (batang persentase)
│  ├─ berita/               # Spotlight (sorotan yang bisa diseret), Archive (saring dan cari), Share
│  ├─ kunjungan/            # Arrival (peta rute), Walk (rute jalan kaki), Request (surat ke humas), Faq
│  ├─ Motion.tsx            # mesin, kurva, reduce motion, transisi halaman; ikut ke semua halaman
│  ├─ Icon.tsx
│  ├─ Map2D.tsx             # denah SVG; dipakai minimap, Mode 2D, /peta, beranda
│  ├─ Pin.tsx               # label pin bernomor di beranda
│  ├─ map/                  # peta 2D/3D di /peta
│  │  ├─ MapApp.tsx         # panel (daftar, tempat, titik, rute), alamat, lokasi perangkat, alat ukur
│  │  ├─ Stage.tsx          # bingkai peta: denah, pin, garis, menu klik kanan, semua tombol
│  │  ├─ engine.ts          # kamera, gerakan tangan, dan gambar tiap frame
│  │  ├─ MapScene.tsx       # three.js, meniru kamera engine; dimuat saat dibutuhkan
│  │  ├─ Search.tsx         # kolom cari dengan saran (combobox)
│  │  ├─ PlaceCard.tsx      # kartu tempat dan tombol aksinya
│  │  ├─ Directions.tsx     # asal, tujuan, waktu, petunjuk belok
│  │  └─ shared.tsx         # tipe Place, localStorage, gaya tombol
│  ├─ home/
│  │  ├─ Cover.tsx          # sampul foto; selayar penuh di beranda, `compact` di halaman lain
│  │  ├─ Motion.tsx         # Later (mesin menyala bergiliran), Reveal, Rise, Words, Line, Unveil, Roll, Hover*: masuk dan reaksi saat ditunjuk
│  │  ├─ Scroll.tsx         # Widen, Drift, ReadAlong, Progress: gerak yang mengikuti gulir
│  │  ├─ Panels.tsx         # panel fakultas yang melebar
│  │  ├─ Action.tsx         # tombol
│  │  ├─ Panorama.tsx       # video drone + pin yang mengikuti gedung (data/pin.json)
│  │  └─ motion-features.ts # bagian Motion yang berat, hanya lewat import()
│  └─ tour/
│     ├─ TourLoader.tsx     # 'use client'; dynamic(() => import('./Tour'), { ssr: false })
│     ├─ Tour.tsx           # <Canvas> + HUD + cek WebGL2
│     ├─ Exterior.tsx       # tanah, jalan, area, dan gedung dari data
│     ├─ model.ts           # memuat model bertekstur dari Blender dan tekstur tanah
│     ├─ buildings.ts       # gedung sederhana dari poligon: tampil sebelum model selesai diunduh atau jika gagal
│     ├─ Interior.tsx       # GLB interior per lokasi
│     ├─ Player.tsx         # kamera, input, gerak, tabrakan
│     ├─ Hud.tsx            # chip, minimap, toolbar, aksi bawah, status
│     ├─ InfoPanel.tsx
│     ├─ Search.tsx
│     └─ store.ts           # zustand
├─ data/
│  ├─ campus.ts             # dua kampus (`sites`): lokasi, bangunan lain, rute tur; daftar prodi
│  ├─ kampus.ts             # id, batas wilayah, dan kampus yang memuat sebuah titik
│  ├─ campus.test.ts        # cek integritas data
│  ├─ prodi.ts              # uraian, akreditasi, nomor SK, daya tampung tiap prodi; situs fakultas
│  ├─ berita.ts             # berita, pengumuman, dan kutipan dari UnimalNews, diperbarui manual
│  ├─ kedatangan.ts         # garis pantai dan rute mobil ke dua kampus (OSRM)
│  ├─ halaman.test.ts       # cek data ketiga halaman itu
│  ├─ osm.ts, osm-reuleut.ts              # DIHASILKAN: gedung, jalan, area dari OpenStreetMap
│  ├─ pin.json              # DIHASILKAN: posisi pin gedung di video hero dan maket kampus
│  └─ elevation.ts, elevation-reuleut.ts  # DIHASILKAN: grid ketinggian SRTM 30 m
├─ scripts/
│  ├─ import-osm.py         # Overpass API → data/osm.ts
│  ├─ import-elevation.py   # OpenTopoData (SRTM 30 m) → data/elevation.ts
│  ├─ export-scene.ts       # data satu kampus → assets/scene.json atau scene-reuleut.json
│  ├─ paint-ground.py       # scene → assets/tanah.png atau tanah-reuleut.png (cat rumput, jalan, lapangan)
│  ├─ tekstur.py            # Blender: 12 tekstur berulang + jaring pagar dan kanstin → assets/tekstur/*.png
│  ├─ lambang.py            # public/images/lambang-unimal.png → assets/lambang.json (garis luar lambang)
│  ├─ gedung.py             # alat gambar dan bentuk tiap gedung Bukit Indah; dipakai render-maket.py
│  ├─ gedung_reuleut.py     # bentuk tiap gedung Reuleut, memakai alat dari gedung.py
│  ├─ render-maket.py       # Blender: model web, cek bidang bertumpuk, maket, frame video hero
│  └─ foto-lokasi.py        # memotret tiap lokasi di /tour untuk kartu tempat di /peta
├─ lib/
│  ├─ collide.ts            # tabrakan lingkaran-vs-poligon (fungsi murni)
│  ├─ collide.test.ts
│  ├─ trees.ts              # posisi pohon: grid acak deterministik, dibuang dekat gedung/jalan
│  ├─ trees.test.ts
│  ├─ camera.ts             # kamera peta: proyeksi, kebalikannya, matrix3d denah
│  ├─ geo.ts                # meter <-> lintang/bujur, format jarak dan waktu, tautan Google Maps
│  ├─ route.ts              # jaringan jalan OSM, rute terpendek, petunjuk belok
│  ├─ map-url.ts            # alamat /peta <-> keadaan panel
│  ├─ search.ts             # pencocokan kata pencarian
│  ├─ contours.ts           # garis kontur tiap 5 m
│  ├─ webgl.ts              # cek WebGL2
│  ├─ map.test.ts           # tes untuk berkas peta di atas
│  ├─ terrain.ts            # kontur tanah + teras gedung, heightAt(x, z)
│  └─ terrain.test.ts
├─ assets/                  # bahan antara Blender (tidak di-serve)
└─ public/models/           # .glb hasil kompresi (di-serve)
```

## 4. Model data

Sistem koordinat: **1 unit = 1 meter**, titik `(0, 0)` = pusat poligon Kampus Bukit Indah di OSM (way 365357853, 5.204444° LU, 97.063995° BT), `+x` = timur, `-z` = utara, `yaw = 0` menghadap utara (`-z`), yaw bertambah berlawanan arah jarum jam (konvensi three.js). Utara peta = utara asli; gedung tidak diputar.

### 4.1 Sumber geometri

`scripts/import-osm.py` mengambil semua `building`, `highway`, `leisure`, `landuse=grass`, dan `amenity=parking` di sekitar kampus lewat Overpass API, memproyeksikan lat/lon ke meter (equirectangular dari titik asal di atas), membuang yang di luar area tur, lalu menulis `data/osm.ts`:

```bash
python scripts/import-osm.py bukit-indah              # atau reuleut; unduh ulang dari Overpass
python scripts/import-osm.py bukit-indah dump.json    # pakai hasil Overpass yang sudah diunduh
```

Nama gedung tidak ada di OSM; nama diambil dari label Google Maps dan dicocokkan ke ID way OSM di `data/campus.ts`. Gedung yang belum ada di OSM (kompleks Fakultas Teknik baru) digambar manual dari citra satelit sebagai poligon. Data OSM berlisensi ODbL: atribusi "© OpenStreetMap" wajib tampil (footer situs dan pojok tur).

Kontur tanah: `scripts/import-elevation.py` mengambil grid ketinggian SRTM 30 m dari OpenTopoData (37 × 41 titik, area tur + 150 m) dan menulis `data/elevation.ts`. Lihat §7.1 untuk cara tanah dibentuk.

```bash
python scripts/import-elevation.py bukit-indah   # atau: reuleut
```

`data/campus.ts` hanya boleh mengimpor data murni lewat path relatif (`./osm.ts`), supaya bisa dijalankan langsung oleh `node --test`.

```ts
export type Category = 'gerbang' | 'akademik' | 'layanan' | 'ibadah' | 'fasilitas' | 'olahraga';
export type Pose = { x: number; z: number; yaw: number };
export type Box = { minX: number; minZ: number; maxX: number; maxZ: number };
export type Pt = [number, number];            // [x, z] dalam meter
export type Style = 'teknik' | 'baru' | 'modern' | 'merah' | 'gelap' | 'exxon' | 'lapangan' | 'plaza';
export type Block = { pts: Pt[]; h: number; style: Style }; // h = 0 = area terbuka

export type Location = {
  id: string;                  // slug unik, dipakai di URL: 'lab-komputer'
  name: string;                // 'Laboratorium Komputer'
  aliases?: string[];          // untuk pencarian: ['labkom', 'lab']
  category: Category;
  description: string;
  hours?: string;              // 'Senin–Jumat, 08.00–16.00'
  access?: string;             // 'Jalur landai dari parkir depan'
  prodi?: string[];            // ID dari `prodi`
  blocks?: Block[];            // massa bangunan (tabrakan, 3D, denah). Tanpa blocks = titik, misalnya simpang masuk
  view: Pose;                  // titik pandang kamera; jika tidak diisi dihitung otomatis dari jalan terdekat
  interior?: {
    model: string;             // '/models/interior-lab-komputer.glb'
    bounds: Box;               // batas ruangan (koordinat lokal interior)
    blocks?: Box[];            // meja/lemari yang tidak boleh ditembus
    spawn: Pose;               // posisi awal di dalam
    exit: Pose;                // posisi di luar (depan pintu) setelah keluar
  };
};

export type Prodi = {
  id: string;                  // 'informatika'
  name: string;                // 'Teknik Informatika'
  jenjang: 'D3' | 'S1' | 'Profesi' | 'Spesialis' | 'S2' | 'S3';
  fakultas: string;            // 'Fakultas Teknik'
  url?: string;                // situs resmi prodi
};

export const campus = {
  name: 'Universitas Malikussaleh',
  // juga: address, mapsUrl, reuleut (alamat kampus kedua), website, pmbUrl, phone, email, whatsapp, visitHours (dipakai halaman konten)
  nearRadius: 15,              // meter dari badan gedung atau titik pandang; dipakai chip & tombol kontekstual
};

// Satu Site per kampus. Koordinat keduanya satu sistem: Reuleut ada di sekitar x −8845, z −3085.
export const sites: Record<CampusId, Site>; /* {
  name, short, bounds,         // bounds = REGION di scripts/kampus.py
  origin,                      // titik nol lokal; tur dan model digambar relatif terhadapnya supaya angka float tetap kecil
  start, tourRoute,            // id lokasi awal dan urutan rute tur
  locations,                   // bernama, bisa diklik
  scenery, sceneryAreas,       // bangunan dan halaman lain: digambar & ditabrak, tidak bisa diklik
  roads, solids,               // polyline jalan + lebar; semua badan bangunan yang ditabrak pemain
} */
export const siteAt: (x: number) => Site;
export const locations: Location[]; // gabungan kedua kampus
export const prodi: Prodi[] = [/* … */];
```

Contoh dua entri (jam layanan dan prodi wajib diverifikasi dengan situs resmi unimal.ac.id):

```ts
{
  id: 'teknik-mesin',
  name: 'Gedung Teknik Mesin',
  category: 'akademik',
  description: 'Gedung jurusan tiga lantai di deretan gedung Teknik sepanjang Jl. Batam: …',
  prodi: ['teknik-mesin'],
  blocks: [block(osm(313177654), 11, 'teknik')],   // poligon dari way OSM 313177654
},
{
  id: 'fakultas-hukum',
  name: 'Fakultas Hukum',
  category: 'akademik',
  prodi: prodiOf('Fakultas Hukum'),
  blocks: [
    block(hukum, 12, 'modern'),
    block(circle(254.5, 82.7, 14), 0, 'plaza'), // plaza bundar di depan
  ],
  view: { x: 230, z: 90, yaw: -1.3 },
}
```

## 5. Halaman dan routing

| Route | Render | Isi |
|---|---|---|
| `/` | statis + komponen Motion | sampul foto, fasilitas + panorama video, fakultas di Bukit Indah, Kampus Reuleut, berita UnimalNews, sejarah + kutipan rektor + CTA PMB |
| `/tour` | shell statis + tur client-only | lihat §6 |
| `/peta` | statis | `<MapApp><Map2D/></MapApp>`: aplikasi peta (§6.7) dengan daftar lokasi per kategori, anchor `#id` |
| `/prodi` | statis + komponen Motion | garis akreditasi, 61 prodi yang bisa dicari dan disaring, rincian per prodi, jalur masuk; anchor `#id` membuka barisnya |
| `/berita` | statis + komponen Motion | sorotan, arsip per rubrik dengan pencarian, pengumuman resmi |
| `/berita/[slug]` | statis (`generateStaticParams`, `dynamicParams = false`) | ringkasan, fakta singkat, tautan ke naskah asli, berita sebelum dan sesudahnya |
| `/kunjungan` | statis + komponen Motion | peta rute dari bandara dan terminal, dua kampus, rute jalan kaki, surat permohonan, tanya jawab |

- Surat di `/kunjungan` disusun di browser dan dibuka lewat `mailto:`; isiannya tidak dikirim atau disimpan situs.
- Jangan impor `data/campus.ts` atau `data/prodi.ts` di client component; kirim yang diperlukan sebagai props dari `page.tsx`, supaya seluruh data tidak ikut terunduh.
- Tiap halaman mengekspor `metadata` (title + description) sendiri (FR-16).
- `/tour` adalah server component tipis yang merender `<TourLoader/>`. `TourLoader` adalah client component yang memanggil `next/dynamic(..., { ssr: false })`; di App Router opsi `ssr: false` hanya boleh dipakai di client component.
- Parameter `?lokasi=<id>` dibaca dengan `new URLSearchParams(location.search)` di dalam `Tour` (sudah client-only), bukan `useSearchParams`, supaya static export tidak butuh Suspense boundary tambahan.
- `next.config.ts`:

```ts
import type { NextConfig } from 'next';

const config: NextConfig = {
  output: 'export',            // build ke folder out/
  images: { unoptimized: true }, // optimasi gambar Next tidak jalan di static export
  trailingSlash: true,         // /peta/ → out/peta/index.html, aman di host statis mana pun
  turbopack: {                 // bawaan create-next-app 16.5: Tailwind lewat loader Turbopack
    rules: { '*.css': { loaders: ['@tailwindcss/turbopack'], as: '*.css' } },
  },
};

export default config;
```

## 6. Tur 3D

### 6.1 Susunan komponen

```
<Tour>                                   cek WebGL2 → jika tidak ada, mode '2d'
 ├─ <Canvas dpr={[1, 1.5]} shadows={!coarsePointer}>
 │   ├─ <PerformanceMonitor onDecline={dpr→1} onFallback={saran Mode 2D}/>
 │   ├─ <Sky/> + hemisphereLight + directionalLight
 │   ├─ <Suspense> scene === 'luar' ? <Exterior/> : <Interior id={scene}/> </Suspense>
 │   └─ <Player/>
 ├─ <Hud/>        chip lokasi, minimap, toolbar, aksi bawah, status (aria-live)
 ├─ <InfoPanel/>
 ├─ <Search/>
 └─ <LoadingOverlay/>  useProgress() → persen
```

Mode 2D tidak me-unmount `<Canvas>`; canvas disembunyikan dan `frameloop` diset `'never'`, supaya kembali ke 3D instan dan posisi tetap.

### 6.2 Kamera dan kontrol (US-003)

Ditulis sendiri di `Player.tsx` (±120 baris), tanpa `PointerLockControls` karena kursor harus tetap terlihat untuk UI.

| Input | Perilaku |
|---|---|
| `W A S D`, panah atas/bawah | Jalan 4 m/s relatif arah pandang; tahan `Shift` untuk berlari 9 m/s |
| Panah kiri/kanan | Menoleh 1,8 rad/s |
| Drag mouse / satu jari | Yaw 0,004 rad/px, pitch dijepit ±60° |
| Klik / tap di tanah (gerak < 6 px) | Set tujuan; pemain bergerak ke sana dengan `damp` dan tetap kena tabrakan |
| Klik / tap gedung | Buka panel lokasi itu (nama objek = `loc:<id>`) |
| `Esc` | Tutup panel / pencarian |
| `/` | Buka pencarian |
| `P` (hanya `?debug=1`) | `console.log` pose saat ini sebagai JSON, untuk diisi ke `view` di data |

- Tinggi mata tetap `y = 1.6`.
- Event keyboard diabaikan jika fokus ada di `input`/`textarea`, supaya mengetik di pencarian tidak menggerakkan kamera.
- Posisi pemain disimpan di objek mutable modul (`playerPose`), **bukan** di state React, supaya tidak re-render 60×/detik. Store hanya diperbarui saat nilai turunan berubah (misalnya `nearId`).

**Perpindahan jauh** (`Ke titik awal`, `Tuju lokasi ini`, rute tur, hasil pencarian, `?lokasi=`): fade hitam 200 ms → set pose → fade masuk. Tidak dianimasikan jalan, sehingga tidak butuh pathfinding dan tidak menembus gedung. Dengan reduced motion, fade dihilangkan (FR-17).

### 6.3 Tabrakan (FR-4)

Pemain = lingkaran radius 0,3 m. Penghalang = poligon `solids` (semua gedung lokasi dan gedung OSM lain, ±135 poligon) di luar, atau `blocks` interior di dalam. Setelah tiap langkah, untuk tiap poligon dicari titik terdekat di tepinya; jika pemain ada di dalam poligon (ray casting) atau lebih dekat dari `r`, ia didorong ke titik itu + `r` searah normal keluar. Lalu posisi dijepit ke `campus.bounds` / `interior.bounds`. Poligon cekung (bentuk L, U) dan gedung miring tertangani.

Kode: `lib/collide.ts` (`inside`, `distance`, `collide`, `move`; `move` memecah langkah panjang supaya pagar tipis tidak terlompati pada fps rendah), dites di `lib/collide.test.ts`.

Batasan yang disengaja: tabrakan dihitung di bidang datar (lereng tidak menghambat), satu lantai. Tinggi mata = `heightAt(x, z)` + 1,6 m, disusulkan halus supaya tidak tersentak di tepi teras. Lihat §13 untuk jalur upgrade.

### 6.4 Lokasi terdekat (US-004, US-006)

Setiap frame: jarak pemain ke tiap lokasi = minimum dari jarak ke poligon `blocks`-nya (0 jika di dalam area terbuka) dan jarak ke `view`-nya, sehingga tiba di titik pandang selalu terhitung "dekat". Ambil yang terdekat di bawah `campus.nearRadius`; jika tidak ada, `nearId = null` dan chip menampilkan nama kampusnya. Untuk ±20 lokasi biaya ini bisa diabaikan. `set({ nearId })` hanya dipanggil jika nilainya berubah.

Tombol kontekstual:
- di luar, `nearId` ada → `Lihat <nama>` (buka panel)
- di luar, `nearId` kosong → `Lihat fasilitas` (buka pencarian)
- di dalam → `Keluar dari ruangan`

### 6.5 Interior (US-007)

- `Masuk ke ruang dalam` → fade → `scene = id` → `<Interior/>` memuat `interior.model` dengan `useGLTF`, pemain ke `interior.spawn`.
- `Keluar dari ruangan` → fade → `scene = 'luar'`, pemain ke `interior.exit`.
- Saat panel lokasi berinterior dibuka, panggil `useGLTF.preload(model)` supaya masuknya cepat.
- Interior memakai koordinat lokalnya sendiri; tidak diletakkan di dalam model eksterior.

### 6.6 Rute tur, 360°, pencarian

- **Rute tur (US-008):** `routeIndex` di store. Mulai = `0`; tiap perubahan indeks → perpindahan jauh ke `view` lokasi itu + buka panel. Perhentian terakhir menampilkan CTA PMB & Kunjungan. Drag/jalan manual tidak membatalkan rute; hanya `Akhiri tur`.
- **360° (US-010):** `spinning = true` → yaw bertambah `2π / 12 detik` di `useFrame`; berhenti setelah satu putaran atau saat ada input apa pun. Disabled jika reduced motion.
- **Pencarian (US-009):** filter `locations` di mana `name` atau `aliases` mengandung query, setelah `toLowerCase()` dan `normalize('NFD').replace(/\p{Diacritic}/gu, '')`. Daftar memakai pola combobox ARIA (`role="combobox"` + `role="listbox"`).

### 6.7 Denah 2D dan minimap (US-004, US-011, US-015)

`Map2D` adalah satu komponen SVG murni (bisa jadi server component):
- `viewBox` dari `campus.bounds`; area OSM, jalan sebagai `<polyline>` selebar jalan aslinya, gedung lain abu-abu, dan satu `<path>` per block lokasi (warna per kategori).
- Tiap gedung dibungkus `<a href="/peta/#<id>" data-id="<id>">`, jadi di `/peta` langsung berfungsi tanpa JS.
- Di tur, wrapper client memasang satu `onClickCapture` pada container: `preventDefault()` lalu buka panel dari `data-id`. Satu komponen, tiga pemakaian, tanpa meneruskan fungsi dari server.
- Minimap = `Map2D` kecil yang mengikuti pemain: tiap `requestAnimationFrame`, `viewBox` diset ke kotak 240 m berpusat di pemain dan penanda (segitiga) diputar sesuai yaw, langsung lewat atribut DOM tanpa state React.

**Aplikasi peta di `/peta`.** `MapApp` (panel) + `Stage` (bingkai dan tombol) + `Engine` (kamera dan gerakan):
- **Kamera tanpa three.js.** `lib/camera.ts` berisi proyeksi, kebalikannya, dan `matrix3d` untuk denah. `Engine` menggerakkan denah SVG, pin HTML, dan garis SVG dengan hitungan yang sama, jadi 2D langsung bisa dipakai dan tetap lengkap tanpa WebGL2. React hanya menulis `data-x`, `data-z`, `data-pts`; posisinya diatur `Engine` tiap frame, dan tidak ada frame yang digambar saat peta diam.
- **3D menumpang.** `MapScene` (three.js) baru diunduh saat peta dimiringkan atau lapisan udara dipilih. Ia meniru kamera `Engine` dan digambar di frame yang sama. Makin tegak lurus, scene dipipihkan (`scale.y`) sampai rata dengan denah: di bawah 0,08 rad hanya denah, di atas 0,6 rad sepenuhnya 3D. Dilepas di bawah 0,26 rad, peta kembali ke 2D.
- **Gerakan.** Mouse: seret menggeser, roda memperbesar di titik kursor, klik ganda mendekat, seret kanan atau `Ctrl`/`Shift` + seret memutar dan memiringkan. Sentuh: satu jari menggeser, dua jari mencubit, memutar, atau (naik-turun bersama) memiringkan, tekan lama membuka menu. Papan ketik: panah, `+`, `-`, `Shift` + panah, `Home`.
- **Alamat adalah sumber keadaan** (`lib/map-url.ts`): `#<id>`, `#kategori-<id>`, `?titik=<lat,lng>`, `?dari=&ke=`. "Lokasi saya" ditulis `saya`, tanpa koordinat, supaya tautan rute tidak membocorkan posisi pengirim.
- **Rute** (`lib/route.ts`): Dijkstra di jaringan jalan OSM; ruas yang bertemu memakai titik yang sama persis, dan potongan yang tidak tersambung dibuang. Waktu adalah perkiraan (jalan kaki 4,5 km/jam, kendaraan 20 km/jam); data arah satu jalur dan larangan masuk tidak ada.
- **Data lokasi dikirim sebagai props** dari `peta/page.tsx`, jadi `data/campus.ts` tidak ikut ke JavaScript awal. Jaringan jalan dimuat saat rute atau titik bebas dibuka.
- **HP.** Panel adalah lembar yang bergulir biasa di atas peta `sticky`. `--cover` = tinggi peta yang tertutup lembar; `Engine` menggeser titik tengah kamera ke bagian yang terlihat.
- Tur menerima `/tour/?titik=<lat,lng>` untuk mulai dari titik bebas di dalam batas kampus.

### 6.8 Store

```ts
// components/tour/store.ts
type TourState = {
  mode: '3d' | '2d';
  scene: 'luar' | string;        // 'luar' atau id lokasi berinterior
  nearId: string | null;
  panelId: string | null;
  routeIndex: number | null;     // null = tidak sedang rute tur
  spinning: boolean;
  fading: boolean;
  status: string;                // pesan kiri bawah
  jumpTo: (pose: Pose, scene?: TourState['scene']) => void; // fade + set pose
};
```

## 7. Aset 3D

### 7.1 Dua lapis

1. **Model bertekstur (yang dilihat pengunjung):** `model.ts` memuat satu berkas per kampus: `public/models/kampus.v5.glb` (Bukit Indah, `scripts/gedung.py`) atau `reuleut.v3.glb` (Reuleut, `scripts/gedung_reuleut.py`). Keduanya dibuat di Blender di atas poligon yang sama. Satu node per lokasi (`loc:<id>`) dan satu node `lain` untuk bangunan lain (103 di Bukit Indah, 31 di Reuleut). Reuleut punya satu node lagi, `halaman`: parkir dan pelataran beton, dengan kanstin, pulau rumput, dan tangga. Tabrakan, klik, dan pencarian tetap memakai poligon di data.
2. **Gedung dari data (cadangan):** sebelum model selesai diunduh, atau jika gagal, `buildings.ts` mengekstrusi tiap poligon setinggi `h`, menambah pita jendela per lantai, dan atap sesuai `style`: pelana, perisai (`exxon`), atau datar (`modern`).

   Selain gedung, semuanya dihitung dari `data/campus.ts` + `data/osm.ts`. Jalan = pita segitiga mengikuti polyline OSM. Pohon (`lib/trees.ts`): titik grid 11 m yang digeser acak dengan seed tetap, dikelompokkan dengan value noise supaya ada rumpun dan tanah lapang, lalu dibuang jika dekat gedung (6 m untuk gedung lokasi, 3 m lainnya), jalan, lapangan, atau garis pandang dari titik pandang ke gedungnya; hutan berlanjut 120 m di luar area tur. Hasilnya ±5.000 pohon dalam dua `InstancedMesh` (batang + tajuk) = dua draw call (`components/tour/Trees.tsx`). Pohon tidak ditabrak supaya klik-untuk-berjalan tidak tersangkut.

   Tanah (`lib/terrain.ts`): grid SRTM dihaluskan (Gauss σ 45 m, karena SRTM ikut mengukur tajuk pohon), dijadikan relatif terhadap rata-rata, dan memudar ke tinggi 0 dalam 90 m dari tepi grid supaya menyambung dengan dataran datar di luarnya. Beda tinggi di area tur ±45 m (Rektorat dan Fakultas Hukum di punggung bukit). Di atas kontur itu dibuat teras datar: satu teras per lokasi setinggi tanah di titik pandangnya (gedung, halaman, dan pelataran lurus dari titik pandang ke gedung), satu teras per gedung lain dan per lapangan/kolam/parkir. `y` di data menggantikan tinggi dari kontur bila tidak cocok dengan foto (halaman rektorat dan auditorium Reuleut). Tanah melandai dari tepi teras ke kontur sejauh maks(8 m, 4 × beda tinggi). Area rumput OSM tidak didatarkan tetapi dicat ke warna tanah. Hasilnya dicacah ke grid 4 m (271 × 301 titik) yang dipakai bersama oleh mesh tanah dan `heightAt`, dengan diagonal segitiga yang sama supaya pemain menapak tepat di permukaan. Dinding gedung ditanam 3 m di bawah lantainya; jalan dicacah per 4 m dan diangkat 12 cm di atas tanah; pohon dan matahari ikut `heightAt`.

   Pohon juga dibuang dari segitiga antara titik pandang dan kedua ujung gedung, supaya mukanya terlihat utuh. Tur dan peta memakai cahaya serta `NeutralToneMapping` yang sama; bawaan three.js (ACES) menggelapkan warna dinding.

### 7.2 Gedung di Blender

- **Satuan dan arah** sama dengan §4: 1 unit = 1 m, x data = x Blender, z data = −y Blender.
- **`gedung.py`** berisi satu fungsi per gedung yang bentuknya khas (`KHUSUS`) dan bentuk umum untuk sisanya (`rumah`, `balai`, `jurusan`, `kuliah`). Tiap gedung digambar di sumbunya sendiri: `u` sepanjang sisi panjang, `v` sisi pendek, `h` tinggi.
- **Tekstur** (`tekstur.py`) tidak memakai foto: tiap ubin adalah relief yang dimodel mengikuti foto lapangan lalu dirender tegak lurus. Yang abu-abu diwarnai per gedung lewat warna titik, jadi 12 tekstur cukup untuk seluruh kampus. `kanstin` (hitam-kuning) digambar langsung. Satu lagi, `jaring`, tembus pandang untuk pagar dan net: digambar dari dua sisi, tidak menjatuhkan bayangan di web, dan dilewati `cek`.
- **Lapangan Bukit Indah** ikut model: `lapangan_keras` (voli, dua tenis, dua basket) dan `lapangan_bola`. Blok datar (`h = 0`) saja tidak diekspor, jadi pagar, bangku, dan gawang dicatat sebagai blok setinggi aslinya di `campus.ts`; dari situ juga tabrakannya. Setelah model dimuat, `Exterior.tsx` menyembunyikan poligon hijau polosnya dan mewarnai rumput lapangan bola di mesh tanah.
- **Halaman Reuleut** (`halaman` di `gedung_reuleut.py`): isi, pulau rumput, dan bukaan kanstin tiap petak dicatat sebagai persegi yang diukur dari citra satelit. Pelatarannya dihamparkan mengikuti segitiga mesh tanah (`selimut`), jadi tanah tidak menembusnya. Setelah model dimuat, `Exterior.tsx` menyembunyikan poligon polosnya; di Bukit Indah poligon itu tetap dipakai, bertekstur `lantai.webp` atau aspal.
- **Lambang dan tulisan** adalah geometri, bukan tekstur, supaya tajam dari dekat. Lambang ditelusuri dari `public/images/lambang-unimal.png`. Tulisan memakai huruf bawaan Blender, bukan huruf aslinya. Hanya nama yang terlihat di foto yang dipasang.

| Gedung | Lambang | Tulisan |
|---|---|---|
| Laboratorium Energi Terbarukan | ya | Universitas Malikussaleh, Laboratorium Teknik Energi Terbarukan |
| Monumen Unimal Hebat | ya | UNIMAL HEBAT |
| Perpustakaan dan Pusat Kegiatan | ya | Perpustakaan dan Pusat Kegiatan Mahasiswa, Universitas Malikussaleh |
| Fakultas Ekonomi dan Bisnis | ya | Fakultas Ekonomi |
| FISIP | ya | Universitas Malikussaleh, FISIP |
| Fakultas Hukum | di kaca | Fakultas Hukum |
| Fakultas Teknik | – | Gedung Dekanat, Auditorium Teknik |
| Teknik Kimia, Teknik Elektro | – | papan nama di samping pintu |
| GKU C | – | GKU C |

- **Jarak antarbidang ≥ 3,5 cm.** Dua bidang yang lebih rapat berkedip saat kamera bergerak. `cek` mencari semuanya, juga antargedung.
- **Semua bidang satu sisi.** Bidang yang menghadap arah salah tidak tergambar dan tampak sebagai lubang. `cek` menembakkan sinar ke tiap bangunan dari 16 arah, setinggi mata dan dari udara, lalu melaporkan bidang yang terkena dari belakang. Dua belas yang tersisa masing-masing hanya terkena 1–2 sinar.

Dari mana bentuk tiap gedung diambil:

- Foto lapangan di Google Maps (Monumen Unimal Hebat, Taman Rindang Kampus Bukit Indah), UnimalNews, situs FT, FH, dan prodi Teknik Kimia serta Teknik Elektro, dan Instagram perpustakaan. Foto hanya dilihat sebagai acuan; tidak ada yang disalin ke proyek.
- Lapangan: letak dan ukuran dari citra satelit Google Maps; pagar, tiang, ring, dan warnanya dari foto tempat di Google Maps (2019–2026) dan UnimalNews.
- Perkiraan karena tidak ada fotonya: warna Teknik Sipil dan Teknik Industri, seluruh RKU A, letak sebagian pintu pagar lapangan, garis lapangan bola (di citra satelit tidak terlihat; sengaja dilebarkan ke 30 cm supaya terbaca di peta), dan sisi gedung yang tidak terlihat di foto.

**Reuleut** memakai alat dan tekstur yang sama. `Gedung(M, b, turn)` memutar denah supaya muka gedung selalu di `+v`; `Sisi` menggambar satu sisi dinding (jendela, pilaster, lengkung). Acuannya:

- Foto udara gedung baru di `public/images/kampus/`, video profil universitas ([2019](https://www.youtube.com/watch?v=hHTyKuwa3Sg), [2025](https://www.youtube.com/watch?v=iib94OMJ7vc)), [video keliling kampus](https://www.youtube.com/watch?v=S4_PpGets6I), foto tempat dan citra satelit di Google Maps, dan UnimalNews. Semuanya hanya dilihat, tidak disalin.
- Bangunan yang belum ada di OSM (gerbang, tugu, taman, asrama, lapangan voli, dan sebagian bangunan kecil) diletakkan dari citra satelit, ketelitiannya ±3–6 m.
- Perkiraan: Teknik Informatika, pembagian jendela asrama, gedung baru di timur GKU D, balai beratap seng di utara Aula Sultan, rumah kecil di sepanjang jalan, dan sisi gedung yang tidak terlihat di foto.
- Aula Sultan: bekas kantor pusat di sisi utaranya terbakar pada 2017 dan digambar tanpa atap seperti di citra satelit.

### 7.3 Membuat ulang model

Jalankan setiap kali `data/campus.ts`, `gedung.py`, atau tekstur berubah:

```bash
node scripts/export-scene.ts bukit-indah
python scripts/paint-ground.py
blender -b --factory-startup -P scripts/tekstur.py                                # hanya jika tekstur berubah
blender -b --factory-startup -P scripts/render-maket.py -- cek .                  # "TUMPUK total 0"; "LUBANG total" ≤ 12 dengan sinar satuan. Tambahkan `tumpuk` atau `lubang` untuk menjalankan keduanya bersamaan
blender -b --factory-startup -P scripts/render-maket.py -- uji:feb:60 <folder>    # lihat satu gedung dari azimut 60°
blender -b --factory-startup -P scripts/render-maket.py -- glb public/models kampus.v6
python scripts/foto-lokasi.py public/images/lokasi http://localhost:3000          # saat server hidup
blender -b --factory-startup -P scripts/render-maket.py -- lapangan <folder>      # dua lapangan, dilihat dari atas
```

Untuk Reuleut: `node scripts/export-scene.ts reuleut`, lalu perintah yang sama dengan `KAMPUS=reuleut` di depannya dan nama berkas `reuleut.v4`. Koordinatnya relatif terhadap `origin` kampus itu. `assets/reuleut.blend` adalah salinan untuk dilihat atau dirender di Blender; sumber bentuknya tetap `gedung_reuleut.py`.

Naikkan nomor versinya di `model.ts` supaya cache browser lama tidak terpakai. Eksportir membulatkan posisi ke 12 bit secara bawaan, yang menggeser sudut gedung sampai 14 cm; `render-maket.py` memakainya di 20 bit (pergeseran terbesar 0,6 mm di Bukit Indah, 1,6 mm di Reuleut).

### 7.4 Aset halaman konten

Foto di `public/images/kampus/` dan `public/images/berita/` diambil dari unimal.ac.id (`images/Gedung-Baru/`) dan news.unimal.ac.id pada 24 Desember 2026, lalu dipotong dan dikompres ke WebP. Tiap berita butuh dua berkas: `<slug>.webp` (1200×800) dan `<slug>-kecil.webp` (lebar 600 px). `npm run check` gagal jika salah satunya tidak ada.

Video panorama dirender dari data yang sama dengan tur, jadi harus dibuat ulang jika gedung, jalan, atau nomor lokasi berubah:

```bash
node scripts/export-scene.ts bukit-indah
python scripts/paint-ground.py
blender -b --factory-startup -P scripts/render-maket.py -- <tugas> <folder keluaran>
```

| Tugas | Hasil | Tujuan |
|---|---|---|
| `hero` | 345 frame PNG (3 shot × 115 frame), 1920×1080 | `public/video/kampus.mp4` |
| `pin` | posisi pin per 6 frame | `data/pin.json` |

Tugas `hero-tegak`, `maket:<id>`, `kampus`, dan `tempat` masih ada di skrip, tetapi hasilnya tidak dipakai situs sekarang.

Merender 345 frame butuh ±10 menit di GPU Intel UHD dan ±2,5 GB memori; jalankan satu Blender saja. Jika memori habis, GPU bisa terputus dan sisa framenya membeku tanpa pesan galat, jadi pastikan tidak ada dua frame yang sama persis. Rentangnya bisa dibagi: `hero <folder> 0 114`.

Video hero disunting di FilmCraft: shot A, B, C, lalu A lagi, tiap sambungan memakai cross dissolve 14 frame (mulai di frame 101, 202, 303), koreksi warna Lumetri kontras 14, suhu 6, vibrance 12. Yang dipakai hanya frame 14–316 (303 frame, 12,6 detik; ekspor FilmCraft bisa lebih satu frame di tiap ujung, potong dengan `trim=start_frame=1:end_frame=304`), sehingga akhir video menyambung ke awalnya. Angka 14 dan 101 juga dipakai `Panorama.tsx` untuk menempelkan pin; ubah keduanya bersamaan.

FilmCraft membaca urutan gambar sebagai 29,97 fps, jadi timeline juga 29,97 fps (satu gambar = satu frame) dan kecepatan 24 fps dikembalikan saat kompresi:

```bash
ffmpeg -i ekspor.mov -an -vf "setpts=N/24/TB,scale=out_color_matrix=bt709:out_range=tv:sws_dither=ed,format=yuv420p" \
  -r 24 -c:v libx264 -preset slower -crf 26 -aq-mode 3 -aq-strength 1.1 -g 48 \
  -colorspace bt709 -color_primaries bt709 -color_trc bt709 -movflags +faststart public/video/kampus.mp4
```

Poster `kampus.webp` adalah frame pertama video, supaya pergantian dari poster ke video tidak terlihat.

## 8. Anggaran performa

| Item | Batas |
|---|---|
| Model tiap kampus | ≤ 5 MB (sekarang `kampus.v5.glb` 3,3 MB, `reuleut.v3.glb` 3,5 MB); hanya kampus yang dibuka yang diunduh |
| Tiap interior | ≤ 1,5 MB |
| Total unduhan saat masuk `/tour` (JS + aset) | ≤ 8 MB |
| JS halaman konten (gzip) | ≤ 120 KB |
| Video panorama | ≤ 3,5 MB |
| Draw call per frame | ≤ 150 |
| Segitiga per frame, termasuk pohon dan bayangan | ≤ 800 ribu (terukur 490–760 ribu) |
| Ukuran tekstur maksimum | 1024 px |
| FPS | 60 desktop, ≥ 30 HP kelas menengah |
| LCP halaman konten (mobile, 4G) | < 2,5 detik |
| Tur bisa dipakai (4G, HP kelas menengah) | < 5 detik |

Teknik yang dipakai: `dpr={[1, 1.5]}`; `PerformanceMonitor` menurunkan DPR ke 1 saat FPS turun dan menyarankan Mode 2D jika tetap rendah; bayangan hanya di perangkat `pointer: fine` (shadow map 2048); interior di-load saat diperlukan; three.js dimuat hanya di `/tour` dan saat peta 3D di `/peta` dipakai.

Terukur 24 Desember 2026: JS halaman konten 191–201 KB (gzip, tanpa polyfill, sebelum peta 3D dibuka), ditambah 49 KB mesin Motion yang dimuat terpisah. Semuanya masih di atas anggaran 120 KB; three.js (270 KB) hanya dimuat di `/tour` dan peta 3D.

Lighthouse mobile (server lokal, 1,6 Mbps, CPU 4× lebih lambat); hasil antarpengujian bisa berbeda beberapa ratus milidetik di TBT:

| Halaman | Performa | Aksesibilitas | LCP | TBT |
|---|---|---|---|---|
| `/` | 90 | 100 | 2,6 detik | 310 ms |
| `/prodi` | 93–97 | 100 | 2,1–2,3 detik | 140–270 ms |
| `/berita` | 97–98 | 100 | 2,3 detik | 90–140 ms |
| `/berita/[slug]` | 96 | 100 | 2,3 detik | 160 ms |
| `/kunjungan` | 94 | 100 | 2,6 detik | 170 ms |
| `/peta` | 99 | 100 | 0,9 detik | 90 ms |

LCP `/` dan `/kunjungan` sedikit di atas target 2,5 detik; keduanya foto sampul. CLS 0 di semua halaman kecuali `/peta` (0,002). Peta 56–60 FPS saat digeser, diperbesar, dimiringkan, dan diputar di Intel UHD, layar 1440×900.

Cek anggaran: panel Network (ukuran transfer), `?debug=1` menampilkan `<Stats/>` drei dan `gl.info.render.calls`.

## 9. Aksesibilitas

- Semua kontrol HUD adalah `<button>` asli dengan teks atau `aria-label`.
- Pesan status kiri bawah ada di region `aria-live="polite"` (FR-9).
- Panel info: saat dibuka fokus pindah ke judul, `Esc` menutup, fokus kembali ke tombol pembuka.
- Canvas diberi `aria-hidden`; padanan isinya tersedia lewat panel, pencarian, Mode 2D, dan halaman `/peta`.
- `prefers-reduced-motion: reduce` → tanpa fade, tanpa 360°, tanpa damping kamera (FR-17).
- Kontras teks minimal WCAG AA; area sentuh minimal 44×44 px.
- `lang="id"` di `<html>`.

## 10. Styling

`app/globals.css`:

```css
@import "tailwindcss";

@theme {
  --color-brand: #0c1a36;   /* biru tua, warna sekunder unimal.ac.id */
  --color-accent: #087a37;  /* hijau lambang (#0b9444) digelapkan agar teks putih lolos 4.5:1 */
  --color-gold: #e3a413;    /* emas lambang, hanya di atas latar gelap */
  --color-surface: #f7f8f4;
  --color-ink: #14181f;
  --color-muted: #545b57;
  --font-sans: var(--font-poppins), ui-sans-serif, system-ui, sans-serif;
}

@utility font-display { /* judul: Poppins 600, text-wrap: balance */ }
```

Warna diambil dari lambang Unimal dan CSS unimal.ac.id (`--primary_color`, `--secondary_color`), belum dari pedoman identitas resmi. Lambang di `public/images/lambang-unimal.png` dipotong dari `unimal.ac.id/images/Logo-Unimal-BLU.png`. Komponen hanya boleh memakai token (`bg-brand`, `text-ink`), tidak boleh hex langsung, supaya ganti identitas cukup di satu tempat.

## 11. Kualitas, test, dan deploy

### Script `package.json`

```json
{
  "scripts": {
    "dev": "next dev -p 3100",
    "build": "next build && node scripts/csp.ts",
    "lint": "eslint",
    "typecheck": "tsc --noEmit",
    "check": "node --test lib/*.test.ts data/*.test.ts"
  }
}
```

`tsconfig.json` tambahan: `"allowImportingTsExtensions": true` dan `"erasableSyntaxOnly": true`, supaya file `.ts` yang dites bisa dijalankan langsung oleh Node 24 (type stripping) tanpa build. Akibatnya: tidak memakai `enum` atau `namespace`. `package.json` memakai `"type": "module"` supaya Node membaca file test sebagai ES module.

### Test otomatis (`npm run check`)

- `lib/collide.test.ts`: titik jauh tidak berubah; titik menempel sisi didorong tepat sejauh `r`; titik di dalam keluar lewat sisi terdekat; sudut didorong diagonal; gedung miring; poligon cekung (bentuk L); titik tepat di garis tepi; pagar 20 cm tidak tertembus saat berlari pada 10 fps.
- `data/campus.test.ts`: ID lokasi dan prodi unik; semua ID di `tourRoute` dan `location.prodi` ada; `view` dan `interior.exit` tidak menabrak `solids` (pakai `collide`); semua titik poligon dan titik pandang di dalam `campus.bounds`; ID way OSM yang dirujuk harus ada (dicek saat modul dimuat).
- `data/halaman.test.ts`: tiap prodi punya rincian dan tiap fakultas punya situs; berita urut tanggal, slug unik, fotonya ada.
- `lib/terrain.test.ts`: beda tinggi 15–80 m dan lereng antar titik grid < 80%; tanah bertemu dataran luar di tinggi 0; tidak ada sudut gedung yang tanahnya di bawah dasar dinding; titik pandang berdiri di teras lokasinya (selisih < 0,5 m).
- `lib/map.test.ts`: piksel → tanah → piksel kembali ke titik semula, matriks denah sama dengan proyeksi titik, semua pasangan lokasi punya rute yang wajar, alamat bolak-balik, pencarian.
- `lib/trees.test.ts`: lebih dari 1.000 pohon; tidak ada pohon dalam 2 m dari `solids`, di badan jalan, atau dalam 5 m dari titik pandang.

Tidak ada framework E2E di MVP. Tambahkan Playwright jika mulai sering ada regresi di HUD.

### Cek manual sebelum rilis

- Chrome, Firefox, Safari desktop; Chrome Android (HP kelas menengah asli); Safari iOS 17+.
- Lighthouse mobile untuk `/`, `/peta`, `/prodi`, `/berita`, `/kunjungan` (target di PRD §9).
- Jalankan rute tur dari awal sampai akhir; masuk dan keluar interior; buka `?lokasi=` untuk 3 lokasi acak; matikan WebGL (Chrome `--disable-webgl`) dan pastikan jatuh ke Mode 2D.

### Deploy

`npm run build` menghasilkan folder `out/` berisi situs statis lengkap.
- **Vercel:** import repo; Next.js terdeteksi otomatis. Aktifkan Web Analytics di dashboard.
- **Server kampus / host statis lain:** salin isi `out/` ke web root (nginx/Apache). Pratinjau lokal: `npx serve out`. Salin juga header dari `vercel.json` ke konfigurasi server.

### Keamanan

Situs ini statis: tidak ada server, database, login, atau AI, jadi tidak ada yang bisa disuntik di sisi server. Yang dijaga adalah browser pengunjung dan kuota hosting.
- **`vercel.json`:** header CSP, anti-iframe, `nosniff`, dan izin perangkat (hanya lokasi, untuk peta). `routes` menolak pemindai celah (`/wp-admin`, `/.env`, `*.php`) di firewall.
- **`scripts/csp.ts`:** setelah build, mengunci skrip inline tiap halaman dengan hash. Skrip dari domain lain harus didaftarkan di sini dan di `vercel.json`.
- **Alamat halaman:** `?titik=`, `?dari=`, `?ke=`, `?lokasi=`, dan `#id` dicocokkan dengan data; nilai yang tidak dikenal diabaikan.

### Memulai proyek

`create-next-app` menolak folder yang sudah berisi file selain beberapa file umum, jadi buat di folder sementara lalu pindahkan isinya ke sini:

```bash
npx create-next-app@latest tmp-app --ts --tailwind --eslint --app --no-src-dir --import-alias "@/*" --use-npm --yes
npm i three @react-three/fiber @react-three/drei zustand
npm i -D @types/three
```

## 12. Milestone

| Milestone | Isi | Story |
|---|---|---|
| M1 Fondasi | scaffold, `data/campus.ts` + test, header, beranda, peta, prodi, kunjungan | US-001, 014, 015, 016, 017 |
| M2 Tur greybox | scene dari data, Player + tabrakan, chip, minimap, panel, aksi bawah, bantuan, `?lokasi=` | US-002…006, 012, 013 |
| M3 Navigasi | rute tur, pencarian, 360°, Mode 2D + fallback WebGL | US-008…011 |
| M4 Interior & art pass | interior lab komputer, model bertekstur (selesai, §7), cek anggaran performa | US-007 |
| M5 Rilis | verifikasi data resmi, Lighthouse, analytics (jika dipilih), deploy | — |

## 13. Risiko dan jalur upgrade

| Penyederhanaan | Batasnya | Upgrade jika perlu |
|---|---|---|
| Kontur dari SRTM 30 m | SRTM kasar dan ikut mengukur tajuk pohon; bukit kecil hilang saat dihaluskan, teras gedung perkiraan | Ganti `data/elevation.ts` dengan data survei kampus atau DEMNAS (BIG, 8 m) dengan format grid yang sama |
| Lereng tidak menghambat langkah | Pemain bisa berjalan menaiki tanggul teras securam apa pun | Batasi langkah jika `heightAt` naik lebih dari ambang per meter |
| Tanah dan pohon dihitung di browser saat tur dibuka | ±1 detik di laptop (tanah ±0,5 dtk + pohon ±0,5 dtk) | Hitung saat build dan kirim sebagai file biner, atau pindah ke Web Worker |
| Muka gedung mengikuti foto, sisi lain perkiraan | Belum ada foto RKU A, Teknik Sipil, Teknik Informatika Reuleut, dan sisi belakang beberapa gedung | Foto lapangan, lalu perbaiki fungsinya di `scripts/gedung.py` atau `gedung_reuleut.py` |
| Kompleks FT baru digambar dari citra satelit | Bisa meleset beberapa meter | Petakan di OSM, lalu jalankan ulang `import-osm.py` dan ganti poligon manual dengan `osm(id)` |
| Pohon menutupi gedung | Kampus asli rimbun; pohon bisa menghalangi pandangan ke gedung lokasi | Jarak bebas 6 m di sekitar gedung lokasi dan garis pandang dari titik pandang dikosongkan; dicek di `lib/trees.test.ts` |
| Perpindahan jauh dengan fade | Tidak ada animasi "berjalan" ke tujuan | Navmesh + pathfinding |
| Konten di file TypeScript | Admin non-teknis tidak bisa mengedit sendiri | Pindahkan ke JSON/Markdown + Git-based CMS |
| Tanpa E2E test | Regresi UI baru ketahuan saat cek manual | Playwright untuk alur rute tur dan panel |
| Safari iOS punya batas memori WebGL | Tekstur besar bisa membuat tab crash | Sudah dibatasi 1024 px; turunkan ke 512 untuk perangkat `pointer: coarse` jika masih terjadi |
| Jam layanan dan prodi belum resmi | Bisa salah jika lupa diganti | `npm run check` tidak bisa menangkap ini; wajib review data resmi di M5 |
