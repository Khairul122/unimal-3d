# PRD: Website tur kampus 3D Universitas Malikussaleh

> Status: draf v1 · 7 Desember 2026
> Referensi visual: video demo tur kampus 3D (`Download.mp4`, 20 detik, kampus fiktif "Universitas Nusa Cendekia").
> Pasangan dokumen ini: [TECH.md](TECH.md).

## 1. Ringkasan

Website perkenalan kampus Universitas Malikussaleh (Unimal) yang intinya adalah **tur kampus 3D dari sudut pandang orang pertama**, langsung di browser tanpa instalasi. Calon mahasiswa bisa "berjalan" di area kampus, melihat gedung, membaca info tiap fasilitas, masuk ke ruang dalam (misalnya laboratorium), dan menemukan program studi yang terkait dengan gedung itu.

Masalah yang diselesaikan: calon mahasiswa dari luar Lhokseumawe/Aceh Utara sulit membayangkan kampus sebelum mendaftar. Foto dan brosur tidak memberi rasa ruang. Tur 3D memberi pengalaman "datang ke kampus" dan mendorong mereka ke langkah berikutnya: daftar atau jadwalkan kunjungan.

### Yang terlihat di video referensi (dan jadi acuan)

| Elemen | Perilaku di video |
|---|---|
| Header | Logo + nama kampus, menu `Beranda` · `Tur kampus` · `Peta & fasilitas` · `Program studi` · `Berita` · `Kunjungan`, tombol biru tua `Info pendaftaran` |
| Chip lokasi (kiri atas) | Nama area saat ini: `Gerbang & Rektorat`, `Kampus utama`, `Laboratorium Teknologi` |
| Minimap (kiri atas) | Denah gedung tampak atas, kecil, di bawah chip lokasi |
| Toolbar (kanan atas) | `Rute tur`, cari (ikon kaca pembesar), `360°`, `Mode 2D`, bantuan `?` |
| Aksi bawah tengah | `Ke gerbang` (selalu ada) + satu tombol kontekstual merah: `Lihat rektorat`, `Lihat fasilitas`, `Lihat laboratorium`, `Keluar dari ruangan` |
| Pesan kiri bawah | Status aksi terakhir: `Kembali ke luar gedung.`, `Masuk ke Laboratorium Teknologi.` |
| Panel info (kanan) | Kategori (`Akademik`), nama gedung, deskripsi, jam layanan, akses lokasi, tombol `Masuk ke ruang dalam`, daftar `Program terkait`, `Tuju lokasi ini`, `Lihat di peta` |
| Dunia 3D | Gaya low-poly cerah: jalan paving, rumput, pohon, lampu taman, bangku, gedung kaca, kantin beratap, interior lab komputer |

## 2. Tujuan

- G-1: Calon mahasiswa bisa menjelajah kampus utama Unimal secara 3D di desktop dan HP kelas menengah tanpa plugin.
- G-2: Setiap gedung penting punya info yang jelas dan terhubung ke program studi terkait.
- G-3: Tur mengarahkan pengunjung ke aksi konversi: halaman PMB atau jadwal kunjungan.
- G-4: Konten bisa diperbarui (nama gedung, jam, prodi) dengan mengedit satu file data, tanpa menyentuh kode 3D.
- G-5: Tetap bisa dipakai di perangkat lemah atau tanpa WebGL lewat Mode 2D.

## 3. Pengguna

| Persona | Kebutuhan utama |
|---|---|
| Calon mahasiswa (SMA/SMK, 17–19 tahun, mayoritas pakai HP) | Lihat suasana kampus, cari prodi, tahu cara daftar |
| Orang tua calon mahasiswa | Lihat fasilitas, lokasi, akses, keamanan lingkungan |
| Mahasiswa baru | Cari lokasi gedung sebelum hari pertama kuliah |
| Tamu / pengunjung | Cari gedung tujuan dan jam layanan |

## 4. User stories

Setiap story cukup kecil untuk satu sesi kerja. Story UI wajib dicek di browser desktop dan mobile (Chrome DevTools device mode + satu HP Android asli).

### US-001: Data kampus dalam satu file
**Deskripsi:** Sebagai pengelola konten, saya ingin semua lokasi, rute tur, dan prodi ada di satu file data supaya bisa diubah tanpa menyentuh kode 3D.

**Kriteria penerimaan:**
- [ ] File `data/campus.ts` berisi daftar lokasi, rute tur, dan program studi sesuai skema di TECH.md
- [ ] Mengubah nama atau deskripsi lokasi di file itu langsung terlihat di panel info, minimap, Mode 2D, pencarian, dan halaman Peta & fasilitas
- [ ] Cek integritas data (`npm run check`) gagal jika rute tur atau prodi merujuk ID yang tidak ada
- [ ] Typecheck dan lint lolos

### US-002: Scene kampus 3D (greybox)
**Deskripsi:** Sebagai pengunjung, saya ingin melihat kampus dalam 3D supaya punya gambaran ruang yang nyata.

**Kriteria penerimaan:**
- [ ] Halaman `/tour` menampilkan tanah, jalan, dan semua gedung dari `data/campus.ts` di posisi dan ukuran yang benar
- [x] Gedung memakai bentuk, bahan, dan warna yang mengikuti foto lapangan; lambang dan nama dipasang jika terlihat di foto (daftarnya di TECH.md §7.2)
- [ ] Ada langit, cahaya matahari, dan bayangan (bayangan boleh mati di mobile)
- [ ] Layar loading dengan progres persen tampil sampai aset siap
- [ ] Kamera mulai di titik `gerbang`
- [ ] Dicek di browser desktop dan mobile

### US-003: Berjalan sudut pandang orang pertama
**Deskripsi:** Sebagai pengunjung, saya ingin berjalan dan melihat sekeliling dengan kontrol yang mudah di laptop maupun HP.

**Kriteria penerimaan:**
- [ ] Desktop: `W A S D` / tombol panah untuk jalan, drag mouse untuk menoleh
- [ ] Mobile: drag satu jari untuk menoleh, tap di tanah untuk berjalan ke titik itu
- [ ] Desktop: klik di tanah juga berjalan ke titik itu
- [ ] Tinggi mata tetap ±1,6 m, gerakan halus (tanpa patah-patah)
- [ ] Pengunjung tidak bisa menembus gedung dan tidak bisa keluar dari batas kampus
- [ ] Kursor tetap terlihat (tidak memakai pointer lock) supaya UI bisa diklik
- [ ] Dicek di browser desktop dan mobile

### US-004: Chip lokasi dan minimap
**Deskripsi:** Sebagai pengunjung, saya ingin tahu saya sedang di mana supaya tidak tersesat.

**Kriteria penerimaan:**
- [ ] Chip kiri atas menampilkan nama lokasi terdekat dalam radius yang ditentukan, atau `Kampus utama` jika tidak dekat lokasi mana pun
- [ ] Minimap menampilkan denah gedung tampak atas, titik posisi pengunjung, dan arah pandang
- [ ] Gedung yang sedang dekat disorot di minimap
- [ ] Klik minimap membuka Mode 2D
- [ ] Dicek di browser desktop dan mobile

### US-005: Panel info gedung
**Deskripsi:** Sebagai calon mahasiswa, saya ingin membaca info gedung dan prodi terkait saat saya berada di dekatnya.

**Kriteria penerimaan:**
- [ ] Panel muncul saat tombol `Lihat <nama>` diklik, atau saat gedung diklik langsung di scene
- [ ] Isi panel: kategori, nama, deskripsi, jam layanan, akses lokasi, daftar program terkait (tautan ke `/prodi#<id>`)
- [ ] Tombol `Masuk ke ruang dalam` hanya muncul jika lokasi punya interior
- [ ] Tombol `Tuju lokasi ini` membawa kamera ke titik pandang gedung; `Lihat di peta` membuka `/peta#<id>`
- [ ] Panel bisa ditutup dengan tombol `×` dan tombol `Esc`
- [ ] Di mobile panel tampil sebagai bottom sheet, bukan menutupi seluruh layar
- [ ] Dicek di browser desktop dan mobile

### US-006: Tombol aksi kontekstual dan pesan status
**Deskripsi:** Sebagai pengunjung yang bingung harus ke mana, saya ingin tombol yang menyarankan langkah berikutnya.

**Kriteria penerimaan:**
- [ ] Tombol `Ke gerbang` selalu ada dan membawa kamera kembali ke gerbang
- [ ] Tombol merah berubah sesuai konteks: `Lihat <nama lokasi terdekat>` di luar, `Keluar dari ruangan` di dalam interior
- [ ] Setiap aksi menulis pesan singkat di kiri bawah (contoh: `Masuk ke Laboratorium Teknologi.`) yang diumumkan ke pembaca layar
- [ ] Dicek di browser desktop dan mobile

### US-007: Masuk ke ruang dalam
**Deskripsi:** Sebagai calon mahasiswa, saya ingin melihat isi laboratorium supaya tahu fasilitas praktikumnya.

**Kriteria penerimaan:**
- [ ] `Masuk ke ruang dalam` memuat scene interior lokasi itu dengan transisi fade
- [ ] Di dalam, kontrol jalan sama dengan di luar dan tidak bisa menembus dinding
- [ ] `Keluar dari ruangan` mengembalikan pengunjung ke depan pintu gedung tersebut
- [ ] MVP: minimal 1 interior (laboratorium komputer)
- [ ] Dicek di browser desktop dan mobile

### US-008: Rute tur terpandu
**Deskripsi:** Sebagai pengunjung yang tidak mau menjelajah sendiri, saya ingin tur otomatis yang membawa saya ke titik-titik penting.

**Kriteria penerimaan:**
- [ ] `Rute tur` membuka daftar perhentian sesuai urutan `tourRoute` di data
- [ ] Mulai tur: kamera berpindah ke perhentian pertama dengan transisi fade singkat dan panel info terbuka
- [ ] Ada tombol `Sebelumnya`, `Berikutnya`, dan `Akhiri tur`, plus penanda `3 / 8`
- [ ] Perhentian terakhir menampilkan ajakan ke PMB dan `Kunjungan`
- [ ] Jika pengguna mengaktifkan reduce motion, kamera berpindah langsung tanpa fade
- [ ] Dicek di browser desktop dan mobile

### US-009: Pencarian lokasi
**Deskripsi:** Sebagai mahasiswa baru, saya ingin mencari gedung berdasarkan nama supaya langsung sampai ke sana.

**Kriteria penerimaan:**
- [ ] Ikon cari membuka kotak pencarian; pintasan `/` juga membukanya di desktop
- [ ] Pencarian mencocokkan nama dan alias lokasi (contoh: "perpus" → Perpustakaan), tidak peka huruf besar/kecil
- [ ] Memilih hasil membawa kamera ke lokasi itu dan membuka panelnya
- [ ] Hasil bisa dipilih dengan keyboard (panah + Enter)
- [ ] Dicek di browser desktop dan mobile

### US-010: Mode 360°
**Deskripsi:** Sebagai pengunjung, saya ingin melihat sekeliling secara otomatis tanpa harus drag.

**Kriteria penerimaan:**
- [ ] `360°` memutar pandangan perlahan satu putaran penuh di posisi saat ini, lalu berhenti
- [ ] Drag atau tombol apa pun menghentikan putaran
- [ ] Tombol tidak aktif jika reduce motion menyala
- [ ] Dicek di browser desktop dan mobile

### US-011: Mode 2D
**Deskripsi:** Sebagai pengunjung dengan HP lemah, saya ingin denah 2D yang ringan sebagai pengganti 3D.

**Kriteria penerimaan:**
- [ ] `Mode 2D` mengganti scene dengan denah SVG tampak atas, digambar dari data yang sama
- [ ] Klik gedung di denah membuka panel info yang sama
- [ ] `Mode 3D` kembali ke posisi terakhir di scene
- [ ] Jika browser tidak mendukung WebGL2, `/tour` otomatis masuk Mode 2D dengan pesan penjelasan
- [ ] Jika frame rate terus rendah, muncul saran beralih ke Mode 2D (tidak dipaksa)
- [ ] Dicek di browser desktop dan mobile

### US-012: Bantuan kontrol
**Deskripsi:** Sebagai pengunjung pertama kali, saya ingin tahu cara bergerak.

**Kriteria penerimaan:**
- [ ] Kunjungan pertama ke `/tour` menampilkan kartu bantuan singkat (kontrol desktop atau mobile sesuai perangkat)
- [ ] Kartu tidak muncul lagi setelah ditutup (disimpan di `localStorage`)
- [ ] Tombol `?` membuka kartu yang sama kapan saja
- [ ] Dicek di browser desktop dan mobile

### US-013: Tautan langsung ke lokasi
**Deskripsi:** Sebagai admin media sosial kampus, saya ingin membagikan tautan yang langsung membuka gedung tertentu.

**Kriteria penerimaan:**
- [ ] `/tour?lokasi=<id>` membuka tur di titik pandang lokasi itu dengan panel terbuka
- [ ] ID tidak dikenal diabaikan dan tur mulai dari gerbang
- [ ] Panel info punya tombol salin tautan
- [ ] Dicek di browser desktop dan mobile

### US-014: Halaman beranda
**Deskripsi:** Sebagai pengunjung dari Google atau Instagram, saya ingin langsung paham isi website dan masuk ke tur.

**Kriteria penerimaan:**
- [ ] Hero dengan judul, satu kalimat penjelasan, foto kampus, dan tombol utama `Mulai tur 3D`
- [ ] Sorotan fasilitas, ringkasan fakultas, Kampus Reuleut, tiga berita dari UnimalNews, sejarah singkat, dan ajakan PMB
- [ ] Gerak memakai Framer Motion dan berhenti di posisi akhirnya saat reduce motion aktif; teks tetap tampil tanpa JavaScript
- [ ] Angka, kutipan, foto, dan berita punya sumber resmi yang ditautkan
- [ ] Video panorama bisa dihentikan dan tidak diputar otomatis di HP atau saat reduce motion atau hemat data aktif
- [ ] Halaman dirender statis (bisa dibaca mesin pencari tanpa JavaScript)
- [ ] Dicek di browser desktop dan mobile

### US-015: Halaman Peta & fasilitas
**Deskripsi:** Sebagai orang tua, saya ingin melihat daftar fasilitas tanpa harus masuk tur 3D.

**Kriteria penerimaan:**
- [ ] Denah 2D + daftar semua lokasi dikelompokkan per kategori
- [ ] Dilihat dari atas peta tampil 2D; dimiringkan ke samping menjadi 3D, dengan nomor lokasi yang sama
- [ ] Tombol cepat `2D` / `3D`; gerakan kamera instan jika `prefers-reduced-motion: reduce`
- [ ] Peta dipakai seperti Google Maps: seret menggeser, roda atau cubitan memperbesar, putar, miringkan, papan ketik, kompas, skala, layar penuh
- [ ] Pencarian menemukan gedung, singkatan, program studi, dan nama jalan
- [ ] Kartu tempat: gambar, keterangan, rute, tur 3D, simpan, bagikan, koordinat, Google Maps, dan tempat di sekitarnya
- [ ] Rute antara dua tempat, titik bebas, atau lokasi perangkat, lewat jalan kampus: jarak, perkiraan waktu, petunjuk belok
- [ ] Klik kanan atau tekan lama: koordinat, rute dari/ke sini, ada apa di sini, ukur jarak, masuk tur 3D di titik itu
- [ ] Lapisan: denah atau udara (model 3D), nama lokasi, garis kontur
- [ ] Setiap keadaan punya alamat sendiri, dan tombol kembali bekerja. Posisi pengunjung tidak pernah ditulis ke alamat atau dikirim ke server
- [ ] Tiap lokasi punya anchor `#<id>`, dan daftar serta denah 2D tetap terbaca tanpa JavaScript atau WebGL2
- [ ] Dicek di browser desktop dan mobile

### US-016: Halaman Program studi
**Deskripsi:** Sebagai calon mahasiswa, saya ingin melihat semua prodi per fakultas dan gedung tempat kuliahnya.

**Kriteria penerimaan:**
- [ ] Prodi dikelompokkan per fakultas, menampilkan jenjang, akreditasi, nomor SK, daya tampung jika ada, dan tautan ke situs fakultas
- [ ] Daftar bisa dicari dan disaring menurut jenjang dan akreditasi
- [ ] Tiap prodi punya anchor `#<id>` yang membuka rinciannya, dan tombol ke gedung terkait di tur
- [ ] Tiga jalur masuk sarjana dijelaskan dengan tautan ke situs PMB resmi
- [ ] Dicek di browser desktop dan mobile

### US-017: Halaman Kunjungan
**Deskripsi:** Sebagai calon mahasiswa, saya ingin tahu cara datang langsung ke kampus.

**Kriteria penerimaan:**
- [ ] Alamat kedua kampus, tautan Google Maps (bukan embed berat), dan kontak
- [ ] Jarak dan waktu tempuh ke tiap kampus dari bandara, terminal, dan kampus lainnya
- [ ] Permohonan kunjungan rombongan disusun menjadi surat yang dibuka di aplikasi email pengunjung
- [ ] Tombol ke WhatsApp humas (`wa.me`) jika nomornya sudah diisi, dan tautan ke situs PMB resmi
- [ ] Tombol `Kunjungan` di header mengarah ke halaman ini dari semua halaman
- [ ] Dicek di browser desktop dan mobile

### US-018: Halaman Berita
**Deskripsi:** Sebagai pengunjung, saya ingin membaca kabar kampus terbaru tanpa meninggalkan situs ini.

**Kriteria penerimaan:**
- [ ] Sorotan, daftar berita yang bisa dicari dan disaring per rubrik, dan pengumuman resmi
- [ ] Tiap berita punya halaman sendiri dengan ringkasan, fakta singkat, dan tautan ke naskah asli di UnimalNews
- [ ] Dicek di browser desktop dan mobile

## 5. Kebutuhan fungsional

- FR-1: Semua lokasi, rute tur, dan prodi harus dibaca dari `data/campus.ts`; rincian prodi, berita, dan rute kedatangan dari berkas lain di `data/`. Tidak ada teks konten yang ditulis langsung di komponen 3D.
- FR-2: `/tour` harus merender scene 3D kampus dengan kamera orang pertama setinggi ±1,6 m.
- FR-3: Sistem harus mendukung kontrol keyboard (WASD/panah), drag untuk menoleh, dan klik/tap di tanah untuk berjalan.
- FR-4: Sistem harus mencegah pengunjung menembus gedung (tabrakan dengan footprint gedung) dan keluar dari batas kampus.
- FR-5: Chip lokasi harus menampilkan lokasi terdekat dalam radius yang ditentukan, atau `Kampus utama`.
- FR-6: Minimap harus menampilkan denah, posisi, arah pandang, dan sorotan gedung terdekat.
- FR-7: Panel info harus menampilkan kategori, nama, deskripsi, jam, akses, prodi terkait, dan aksi (masuk, tuju, lihat di peta, salin tautan).
- FR-8: Tombol `Ke gerbang` harus selalu tersedia; tombol kontekstual berubah sesuai posisi dan status (luar/dalam).
- FR-9: Setiap aksi navigasi harus menulis pesan status yang diumumkan lewat `aria-live="polite"`.
- FR-10: Lokasi dengan interior harus bisa dimasuki dan ditinggalkan; keluar mengembalikan pengunjung ke depan pintu.
- FR-11: Rute tur harus membawa pengunjung melewati perhentian sesuai urutan data, dengan navigasi maju/mundur/akhiri.
- FR-12: Pencarian harus mencocokkan nama dan alias lokasi tanpa peka huruf besar/kecil.
- FR-13: Mode 360° harus memutar pandangan satu putaran dan berhenti saat ada input.
- FR-14: Mode 2D harus menampilkan denah SVG dari data yang sama dan menjadi fallback otomatis saat WebGL2 tidak tersedia.
- FR-15: `/tour?lokasi=<id>` harus membuka tur di lokasi tersebut.
- FR-16: Halaman `/`, `/peta`, `/prodi`, `/berita`, tiap berita, dan `/kunjungan` harus dirender statis dan punya judul serta meta description sendiri.
- FR-17: Saat `prefers-reduced-motion: reduce`, semua perpindahan kamera harus instan dan Mode 360° dinonaktifkan.
- FR-18: Semua kontrol UI di atas scene harus bisa dioperasikan dengan keyboard dan punya label aksesibel.

## 6. Di luar cakupan (non-goals)

- Fitur Google Maps yang butuh data yang tidak dimiliki situs ini tidak dibuat: lalu lintas langsung, ulasan dan foto pengguna, angkutan umum, jam ramai, dan citra satelit.
- Tidak ada login, akun pengguna, atau dashboard admin. Konten diubah lewat file data dan deploy ulang.
- Tidak ada CMS atau database.
- Tidak ada formulir yang menyimpan data di server. Surat kunjungan dibuka di email atau WhatsApp pengunjung, pendaftaran di situs PMB resmi.
- Tidak ada pendaftaran mahasiswa baru di website ini; hanya tautan ke PMB resmi.
- Tidak ada multiplayer, avatar, chat, atau suara narasi.
- Tidak ada VR/WebXR.
- Tidak ada model 3D seluruh kampus secara fotorealistis; gaya low-poly cukup.
- Tidak ada interior untuk semua gedung di MVP (hanya 1; bertambah di fase berikutnya).
- Tidak ada navigasi tangga atau lantai bertingkat di MVP. Medan berbukit ditampilkan dari data SRTM, tetapi lereng tidak menghambat langkah.
- Tidak ada versi bahasa Inggris di MVP.

## 7. Desain

- **Bahasa visual:** mengikuti video referensi. Header terang, panel krem/putih dengan sudut membulat, judul serif, isi sans-serif, satu warna aksen untuk tombol utama.
- **Warna:** pakai warna identitas resmi Unimal dari logo/pedoman identitas kampus. Disimpan sebagai token CSS supaya mudah diganti (lihat TECH.md).
- **Tata letak `/tour` (desktop):** header di atas; scene memenuhi sisa layar; chip lokasi + minimap kiri atas; toolbar kanan atas; pesan status kiri bawah; tombol aksi tengah bawah; panel info kanan.
- **Tata letak `/tour` (mobile):** toolbar diringkas jadi ikon saja; minimap lebih kecil dan bisa disembunyikan; panel info jadi bottom sheet; tombol aksi tetap di bawah dengan area sentuh minimal 44×44 px.
- **Dunia 3D:** low-poly cerah seperti video. Jalan paving merah bata, rumput hijau, pohon peneduh, lampu taman, bangku. Bentuk dan tata letak gedung mengikuti Kampus Bukit Indah yang asli (poligon OpenStreetMap + citra satelit), bukan meniru kampus di video.
- **Nada teks:** bahasa Indonesia santai tapi sopan, kalimat pendek, sentence case (bukan Title Case).

## 8. Pertimbangan teknis

Detail lengkap ada di [TECH.md](TECH.md). Ringkasnya:

- Next.js (App Router, static export) + React Three Fiber. Tanpa backend.
- Satu sumber data (`data/campus.ts`) dipakai oleh scene 3D, minimap, Mode 2D, pencarian, dan halaman konten.
- Target performa: halaman konten LCP < 2,5 detik; tur bisa dipakai < 5 detik di 4G pada HP kelas menengah; 60 fps desktop, ≥ 30 fps HP kelas menengah.
- Total aset 3D yang diunduh saat masuk tur: < 8 MB (terkompresi).

## 9. Ukuran keberhasilan

| Metrik | Target 3 bulan setelah rilis |
|---|---|
| Pengunjung beranda yang memulai tur | ≥ 40% |
| Median durasi sesi di `/tour` | ≥ 2 menit |
| Sesi tur yang mengklik PMB atau `Kunjungan` | ≥ 5% |
| Sesi tur yang menyelesaikan rute tur terpandu | ≥ 25% dari yang memulai rute |
| Sesi yang jatuh ke Mode 2D karena perangkat | < 15% |
| Lighthouse (mobile) halaman konten: performa / aksesibilitas | ≥ 90 / ≥ 95 |

Pengukuran butuh analytics dengan custom event (`tour_start`, `tour_route_complete`, `cta_pmb_click`, `cta_kunjungan_click`, `fallback_2d`). Pilihan alat analytics ada di pertanyaan terbuka.

## 10. Pertanyaan terbuka

1. ~~**Kampus mana yang dimodelkan?**~~ Diputuskan: Kampus Bukit Indah (FT, FEB, FH, FISIP), lalu Kampus Reuleut (Rektorat, FK, FKIP, Pertanian).
2. **Denah asli:** sementara dari OpenStreetMap, label Google Maps, dan citra satelit. Apakah ada site plan resmi (PDF/CAD) dan data kontur untuk memperbaiki tinggi gedung dan bukit?
3. **Daftar lokasi MVP:** gedung mana saja yang wajib ada? Usulan awal: gerbang utama, rektorat, perpustakaan, masjid, auditorium, gedung fakultas, laboratorium komputer, kantin, lapangan olahraga, layanan akademik/PMB.
4. **Data resmi:** siapa yang menyediakan deskripsi gedung, jam layanan, dan daftar prodi yang sudah diverifikasi? Jam layanan dan prodi di repo harus dicek ulang dengan situs resmi unimal.ac.id sebelum rilis.
5. **Identitas visual:** apakah ada izin dan file resmi logo serta pedoman warna Unimal? Ini proyek portofolio pribadi atau akan dipakai resmi oleh kampus?
6. **Interior:** selain laboratorium komputer, interior apa yang paling penting untuk fase 2 (perpustakaan, ruang kuliah, auditorium)?
7. **360°:** cukup putaran otomatis di scene 3D, atau ingin foto panorama 360° asli di titik tertentu?
8. ~~**Analytics:** pakai Vercel Web Analytics, Google Analytics milik kampus, atau tidak sama sekali?~~ Diputuskan: Vercel Web Analytics. Custom event di §9 belum dipasang.
9. **Hosting:** Vercel, atau server milik kampus (static export membuat keduanya bisa)?
10. **Domain:** subdomain kampus (misalnya `tur.unimal.ac.id`) atau domain portofolio pribadi?
