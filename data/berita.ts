// Berita, pengumuman, dan kutipan. Faktanya dari portal resmi news.unimal.ac.id dan unimal.ac.id; ringkasannya ditulis
// ulang untuk situs ini, dan tiap berita menautkan naskah aslinya. Ditulis tangan karena situs ini statis (PRD §6):
// tambahkan berita baru di atas. Beranda memakai berita pertama dan dua `sorotan`, korsel di /berita memakai semua `sorotan`.
export const beritaUrl = "https://news.unimal.ac.id";

export const rubrik = ["Universitas", "Akademik", "Prestasi", "Mahasiswa", "Pengabdian"] as const;
export type Rubrik = (typeof rubrik)[number];

export type Berita = {
  slug: string; // alamat di /berita/, juga nama fotonya: `<slug>.webp` (1200w) dan `<slug>-kecil.webp` (600w)
  tanggal: string;
  rubrik: Rubrik;
  judul: string;
  ringkasan: string;
  isi: string[]; // satu string satu paragraf
  fakta: [label: string, nilai: string][];
  alt: string;
  url: string; // naskah asli
  sorotan?: true;
};

const asli = (path: string) => `${beritaUrl}/index/single/${path}`;

export const berita: Berita[] = [
  {
    slug: "teknik-mesin-unggul",
    tanggal: "2026-12-22",
    rubrik: "Akademik",
    judul: "Teknik Mesin Unimal raih akreditasi Unggul",
    ringkasan: "Program studi ke-26 di Unimal dengan akreditasi Unggul, ditetapkan LAM Teknik dan berlaku sampai Desember 2029.",
    isi: [
      "Program Studi Teknik Mesin naik dari peringkat Baik Sekali menjadi Unggul. Keputusannya diterbitkan LAM Teknik, lembaga akreditasi mandiri untuk program studi keteknikan.",
      "Kenaikan ini didukung kurikulum berbasis capaian lulusan, penguatan dosen, pengembangan laboratorium, dan kerja sama dengan industri. Dari 151 lulusan yang berhasil dilacak, sekitar 80 persen mendapat pekerjaan pertama dalam waktu kurang dari tiga bulan.",
      "Program studi yang berdiri pada 1989 ini mengembangkan tiga bidang: sistem termal dan energi terbarukan, manufaktur dan otomasi, serta material maju dan teknologi daur ulang.",
    ],
    fakta: [
      ["Peringkat", "Unggul"],
      ["Nomor SK", "0820/SK/LAM Teknik/AS/XII/2026"],
      ["Berlaku", "21 Desember 2026 – 20 Desember 2029"],
    ],
    alt: "Jajaran Fakultas Teknik berfoto bersama di ruang rapat fakultas",
    url: asli("8262/teknik-mesin-unimal-raih-akreditasi-unggul-perkuat-mutu-pendidikan-dan-daya-saing-lulusan"),
  },
  {
    slug: "guru-besar",
    tanggal: "2026-12-22",
    rubrik: "Akademik",
    judul: "Unimal tambah dua guru besar dan 17 lektor kepala",
    ringkasan: "Hasil penilaian kenaikan jabatan akademik periode II tahun 2026. Kedua guru besar baru berasal dari Fakultas Hukum.",
    isi: [
      "Kementerian Pendidikan Tinggi, Sains, dan Teknologi menyetujui 19 dari 29 usulan kenaikan jabatan akademik dosen Unimal. Tingkat keberhasilannya 65,5 persen, di atas rata-rata nasional yang berkisar 50 persen.",
      "Dua usulan guru besar yang disetujui adalah Dr Mukhlis dan Dr Sulaiman. Adapun 17 lektor kepala baru tersebar di enam fakultas, terbanyak di Fakultas Ekonomi dan Bisnis dengan enam dosen, disusul Fakultas Teknik dengan empat dosen.",
      "Proses pengusulan berjalan dari awal September sampai pertengahan Desember 2026, termasuk masa perbaikan dokumen setelah penilaian awal.",
    ],
    fakta: [
      ["Guru besar", "2 dosen"],
      ["Lektor kepala", "17 dosen dari 6 fakultas"],
      ["Disetujui", "19 dari 29 usulan"],
    ],
    alt: "Potret seorang dosen berbatik hitam putih",
    url: asli("8265/unimal-tambah-dua-guru-besar-dan-17-lektor-kepala-baru"),
  },
  {
    slug: "kerja-fleksibel",
    tanggal: "2026-12-22",
    rubrik: "Universitas",
    judul: "Unimal terapkan kerja fleksibel jelang libur akhir tahun",
    ringkasan: "Berlaku bagi ASN pada 23 Desember 2026 dan 4 Januari 2027. Layanan tatap muka tetap dijaga sesuai kebutuhan.",
    isi: [
      "Kebijakan ini tertuang dalam Surat Edaran Rektor Nomor 6 Tahun 2026 dan menindaklanjuti kebijakan kementerian untuk melancarkan perjalanan masyarakat selama libur akhir tahun.",
      "Pegawai boleh menyesuaikan lokasi atau waktu kerjanya, dengan syarat tetap mengisi presensi daring, memenuhi jam kerja, dan mencapai target. Petugas layanan tatap muka, kebersihan, dan keamanan tetap bertugas sesuai kebutuhan.",
    ],
    fakta: [
      ["Tanggal", "23 Desember 2026 dan 4 Januari 2027"],
      ["Berlaku bagi", "Aparatur sipil negara di Unimal"],
      ["Dasar", "Surat Edaran Rektor Nomor 6 Tahun 2026"],
    ],
    alt: "Rektor Unimal berpeci dan mengenakan kalung jabatan",
    url: asli("8263/unimal-terapkan-kerja-fleksibel-bagi-asn-jelang-libur-akhir-tahun"),
  },
  {
    slug: "harmony-day",
    tanggal: "2026-12-22",
    rubrik: "Mahasiswa",
    judul: "Harmony Day pererat dosen dan mahasiswa Teknik Industri",
    ringkasan: "Himpunan Mahasiswa Teknik Industri memberi penghargaan kepada dosen dan menggelar donor darah bersama PMI.",
    isi: [
      "Harmony Day digelar Himpunan Mahasiswa Teknik Industri (HIMTI) di Gedung Pusat Kegiatan Mahasiswa, Kampus Bukit Indah. Selain memberi apresiasi kepada para dosen, panitia mengadakan donor darah bersama Palang Merah Indonesia Kota Lhokseumawe.",
      "Ketua Jurusan Teknik Industri, Defi Irwansyah, menilai hubungan yang harmonis dan komunikatif membuat lingkungan belajar lebih nyaman. Ketua HIMTI, Muhammad Fahri Ramadhan, berharap mahasiswa makin aktif dalam kegiatan sosial.",
    ],
    fakta: [
      ["Penyelenggara", "HIMTI Unimal"],
      ["Tempat", "Gedung Pusat Kegiatan Mahasiswa, Kampus Bukit Indah"],
      ["Mitra", "PMI Kota Lhokseumawe"],
    ],
    alt: "Dosen dan mahasiswa Teknik Industri berfoto bersama di aula",
    url: asli("8261/harmony-day-himti-unimal-pererat-kebersamaan-dosen-dan-mahasiswa"),
  },
  {
    slug: "himabis",
    tanggal: "2026-12-22",
    rubrik: "Mahasiswa",
    judul: "125 pengurus baru HIMABIS resmi dilantik",
    ringkasan: "Pengurus Himpunan Mahasiswa Administrasi Bisnis diminta membuat program yang berdampak, bukan sekadar agenda rutin.",
    isi: [
      "Pelantikan pengurus periode 2026/2027 berlangsung di Aula FISIP, Kampus Bukit Indah, dirangkai dengan pembekalan dan rapat kerja. Wakil Dekan III FISIP, Dr Taufik Abdullah, yang melantik pengurus baru.",
      "Ia mengingatkan bahwa setiap program sebaiknya ikut mendorong capaian fakultas dan program studi. Ketua umum yang baru, M. Choirul Rohmadi, mengajak seluruh pengurus memperkuat kerja sama.",
      "Setelah pelantikan, pengurus mengikuti dua sesi materi tentang penguatan organisasi, salah satunya membangun identitas organisasi mahasiswa.",
    ],
    fakta: [
      ["Pengurus", "125 mahasiswa"],
      ["Periode", "2026/2027"],
      ["Tempat", "Aula FISIP, Kampus Bukit Indah"],
    ],
    alt: "Pengurus HIMABIS berjas almamater hijau berdiri saat pelantikan",
    url: asli("8259/pengurus-baru-himabis-dituntut-hadirkan-program-berdampak"),
  },
  {
    slug: "pelantikan-rektor",
    tanggal: "2026-12-21",
    rubrik: "Universitas",
    judul: "Dr Baidhawi dilantik sebagai Rektor Unimal 2026–2030",
    ringkasan: "Pelantikan dilakukan Sekretaris Jenderal Kemdiktisaintek, Prof Badri Munir Sukoco, di Jakarta.",
    isi: [
      "Dr Baidhawi resmi memimpin Universitas Malikussaleh untuk periode 2026–2030. Dalam sambutannya, Prof Badri Munir Sukoco meminta rektor baru segera melakukan konsolidasi internal dan memperkuat kerja sama dengan pemerintah daerah, dunia usaha, dan industri.",
      "Ada dua agenda yang ditekankan kementerian: kesiapan menghadapi perubahan teknologi, dan pendidikan tinggi yang hasilnya dirasakan masyarakat.",
      "Baidhawi adalah akademisi pertanian dengan kepakaran ilmu gulma. Sebelumnya ia menjabat Dekan Fakultas Pertanian dan Wakil Rektor Bidang Kemahasiswaan. Gelar sarjananya dari Universitas Syiah Kuala, magister dan doktornya dari Universitas Padjadjaran.",
    ],
    fakta: [
      ["Masa jabatan", "2026–2030"],
      ["Dilantik", "Senin, 21 Desember 2026, di Jakarta"],
      ["Bidang keahlian", "Ilmu gulma"],
    ],
    alt: "Rektor yang baru dilantik berjabat tangan dengan pejabat kementerian di aula pelantikan",
    url: asli("8256/kemdiktisaintek-resmi-lantik-dr-baidhawi-sebagai-rektor-unimal-periode-2026-2030"),
    sorotan: true,
  },
  {
    slug: "video-kreatif",
    tanggal: "2026-12-21",
    rubrik: "Prestasi",
    judul: "Mahasiswa Akuntansi raih dua penghargaan video kreatif",
    ringkasan: "Muhammad Rio Hamdani menjadi Juara Harapan I di M-Fest IV dan Juara Favorit di PELITA 2026.",
    isi: [
      "Di M-Fest IV yang digelar Universitas Samudra, Langsa, Rio membawa video “Terjebak Zona Nyaman Prompt”. Karyanya mengajak anak muda memakai kecerdasan buatan untuk menguji pemahaman, bukan sekadar meminta jawaban.",
      "Di PELITA 2026 yang diselenggarakan UIN Ar-Raniry Banda Aceh, ia menghubungkan krisis iklim dengan harga kebutuhan pokok dan pengeluaran rumah tangga lewat video “Baca Datanya, Jaga Dompetnya”.",
      "Menurut Rio, literasi bukan hanya soal membaca buku, tetapi juga memahami data dan mengaitkannya dengan persoalan sehari-hari.",
    ],
    fakta: [
      ["M-Fest IV", "Juara Harapan I"],
      ["PELITA 2026", "Juara Favorit"],
      ["Program studi", "Akuntansi, Fakultas Ekonomi dan Bisnis"],
    ],
    alt: "Muhammad Rio Hamdani mengenakan jas almamater hijau Unimal",
    url: asli("8257/mahasiswa-akuntansi-unimal-raih-dua-penghargaan-lewat-video-kreatif-bertema-ai-dan-literasi"),
  },
  {
    slug: "perundungan",
    tanggal: "2026-12-21",
    rubrik: "Pengabdian",
    judul: "Mahasiswa ajak anak panti mengenali perundungan",
    ringkasan: "Himpunan Mahasiswa Manajemen dan LDK Al-Kautsar mengunjungi Panti Asuhan Miftahul Jannah di Dewantara, Aceh Utara.",
    isi: [
      "Anak-anak panti belajar mengenali bentuk perundungan, dampaknya, dan cara saling menghargai. Sesi itu diselingi permainan bersama supaya suasananya cair.",
      "Mahasiswa juga menyerahkan sembako yang dibeli dari pengumpulan infak. Ketua panitia, Tengku Hastrialdi, mengatakan mahasiswa perlu hadir di tengah masyarakat lewat kegiatan yang manfaatnya langsung terasa.",
    ],
    fakta: [
      ["Tanggal", "Minggu, 20 Desember 2026"],
      ["Tempat", "Panti Asuhan Miftahul Jannah, Dewantara"],
      ["Penyelenggara", "Himpunan Mahasiswa Manajemen dan LDK Al-Kautsar"],
    ],
    alt: "Mahasiswa dan anak-anak berfoto di depan gedung panti asuhan bercat biru kuning",
    url: asli("8258/mahasiswa-unimal-edukasi-anak-panti-asuhan-tentang-bahaya-perundungan"),
  },
  {
    slug: "penyuluhan-kolesterol",
    tanggal: "2026-12-18",
    rubrik: "Pengabdian",
    judul: "Mahasiswa Kedokteran edukasi ibu hamil soal kolesterol",
    ringkasan: "Penyuluhan kesehatan digelar di Posyandu Desa Keude Krueng Geukuh, Aceh Utara.",
    isi: [
      "Penyuluhan ini bagian dari praktikum promosi kesehatan mahasiswa Fakultas Kedokteran. Para ibu hamil diajak membedakan kenaikan kolesterol yang wajar selama kehamilan dengan yang berisiko.",
      "Materinya mencakup faktor risiko, dampak bagi ibu dan janin, pola makan bergizi seimbang, aktivitas fisik ringan, dan pentingnya pemeriksaan rutin. Peserta lalu berkonsultasi dalam sesi tanya jawab.",
      "Bidan desa dan kader posyandu mendampingi kegiatan ini dan menyambut baik keterlibatan mahasiswa.",
    ],
    fakta: [
      ["Tanggal", "Kamis, 17 Desember 2026"],
      ["Tempat", "Posyandu Desa Keude Krueng Geukuh"],
      ["Bagian dari", "Praktikum promosi kesehatan"],
    ],
    alt: "Mahasiswa Fakultas Kedokteran berjas almamater hijau berfoto bersama peserta penyuluhan di depan posyandu",
    url: asli("8254/mahasiswa-fk-unimal-gelar-penyuluhan-bahaya-kolesterol-tinggi-pada-ibu-hamil-di-krueng-geukuh"),
  },
  {
    slug: "himasi",
    tanggal: "2026-12-18",
    rubrik: "Pengabdian",
    judul: "HIMASI rayakan hari jadi ke-11 di panti asuhan",
    ringkasan: "Himpunan Mahasiswa Sistem Informasi berbagi dengan anak-anak Panti Asuhan Darul Falah, Lhokseumawe.",
    isi: [
      "Acara dibuka dengan kisah para nabi dan pengetahuan dasar Islam, lalu tanya jawab yang diikuti anak-anak dengan antusias. Setelah salat berjamaah, panitia memotong tumpeng dan menyerahkan bantuan sembako.",
      "Ketua HIMASI, Nursultan Rahmadsyah, mengatakan hari jadi organisasi sebaiknya menumbuhkan kepedulian, bukan hanya diisi acara seremonial.",
    ],
    fakta: [
      ["Tanggal", "Minggu, 13 Desember 2026"],
      ["Tempat", "Panti Asuhan Darul Falah, Lhokseumawe"],
      ["Penyelenggara", "HIMASI Unimal"],
    ],
    alt: "Pengurus HIMASI dan anak-anak panti asuhan berfoto bersama di dalam aula",
    url: asli("8253/himasi-unimal-rayakan-hut-ke-11-dengan-berbagi-kebahagiaan-di-panti-asuhan"),
  },
  {
    slug: "senat",
    tanggal: "2026-12-17",
    rubrik: "Akademik",
    judul: "Senat setujui pengusulan Aiyub sebagai guru besar",
    ringkasan: "Dosen Administrasi Publik itu meneliti tata kelola kolaboratif, kebijakan publik, dan transformasi digital UMKM.",
    isi: [
      "Rapat pleno Senat Unimal di Kampus Reuleut menyetujui rekomendasi pengusulan guru besar bagi Dr Aiyub, dosen Program Studi Administrasi Publik, FISIP.",
      "Aiyub menamatkan sarjana di Unimal pada 1992, magister di Universitas Brawijaya pada 2003, dan doktor di Universitas Diponegoro pada 2023. Dalam lima tahun terakhir ia juga menulis sejumlah buku, di antaranya tentang kebijakan publik dan metode penelitian kualitatif.",
    ],
    fakta: [
      ["Rapat pleno", "Kamis, 17 Desember 2026"],
      ["Tempat", "Ruang Rapat Senat, Kampus Reuleut"],
      ["Program studi", "Administrasi Publik, FISIP"],
    ],
    alt: "Anggota Senat Unimal berfoto bersama di ruang rapat senat",
    url: asli("8252/senat-unimal-setujui-pengusulan-aiyub-sebagai-guru-besar"),
  },
  {
    slug: "konferensi-konstitusi",
    tanggal: "2026-12-17",
    rubrik: "Prestasi",
    judul: "Dosen FKIP masuk 10 besar pemakalah konferensi MPR RI",
    ringkasan: "Muhammad Iqbal mengusulkan standar minimum hak warga yang caranya bisa disesuaikan daerah berotonomi khusus.",
    isi: [
      "Konferensi Nasional Konstitusi 2026 menerima 832 karya ilmiah dan memilih 60 makalah untuk enam tema. Makalah Muhammad Iqbal menjadi satu dari 10 yang lolos dari 158 naskah pada tema desentralisasi dan otonomi daerah.",
      "Dalam makalahnya, dosen Fakultas Keguruan dan Ilmu Pendidikan itu mengusulkan agar haluan negara menetapkan standar minimum hak dasar warga, sementara cara mencapainya diserahkan kepada daerah berotonomi khusus seperti Aceh.",
      "“Prinsipnya sederhana: negara menjaga lantainya, daerah mengisi ruangnya,” kata Iqbal.",
    ],
    fakta: [
      ["Acara", "Konferensi Nasional Konstitusi 2026"],
      ["Tanggal", "15–16 Desember 2026, di Jakarta"],
      ["Terpilih", "60 dari 832 karya ilmiah"],
    ],
    alt: "Muhammad Iqbal memegang piagam penghargaan di depan panggung Konferensi Nasional Konstitusi 2026",
    url: asli("8251/dosen-unimal-masuk-10-besar-pemakalah-terbaik-konferensi-nasional-konstitusi-mpr-ri-2026"),
    sorotan: true,
  },
  {
    slug: "strategi-snbp",
    tanggal: "2026-12-16",
    rubrik: "Akademik",
    judul: "FKIP bekali siswa lima sekolah strategi SNBP 2027",
    ringkasan: "Sosialisasi untuk siswa kelas XII di Aceh Tamiang dan Langkat tentang aturan seleksi dan cara memilih program studi.",
    isi: [
      "Tim Fakultas Keguruan dan Ilmu Pendidikan mendatangi SMAN 2 Kejuruan Muda dan MAN 2 Aceh Tamiang di Aceh, serta SMAN 1 Brandan Barat, SMAN 1 Tanjung Pura, dan MAN 3 Langkat di Sumatera Utara.",
      "Siswa mendapat penjelasan tentang ketentuan Seleksi Nasional Berdasarkan Prestasi dan cara memilih program studi sesuai minat dan rekam jejak nilainya. Wakil Dekan Bidang Akademik, Aklimawati, menyarankan siswa bersiap sejak dini.",
    ],
    fakta: [
      ["Tanggal", "Selasa, 15 Desember 2026"],
      ["Sekolah", "5 sekolah di Aceh dan Sumatera Utara"],
      ["Materi", "Aturan SNBP dan pemilihan program studi"],
    ],
    alt: "Siswa berseragam putih duduk menyimak sosialisasi, mahasiswa berjas hijau di barisan belakang",
    url: asli("8250/fkip-unimal-bekali-strategi-lolos-snbp-2027-di-lima-sekolah-sma"),
  },
  {
    slug: "exchange",
    tanggal: "2026-12-16",
    rubrik: "Mahasiswa",
    judul: "Cerita pertukaran pelajar ke Malaysia di Hualcast",
    ringkasan: "Himpunan Mahasiswa Psikologi mengundang Zunianda Firdaus Sirait berbagi pengalaman mengikuti Synergy Exchange.",
    isi: [
      "Dalam siaran langsung di Instagram HIMAPSI, Zunianda menceritakan persiapan sebelum berangkat: surat penerimaan dari kampus tujuan, paspor, dan kesiapan mental menghadapi budaya baru.",
      "Menurutnya, urusan administrasi saja tidak cukup. Mahasiswa juga perlu berani mencoba dan mau beradaptasi. Peserta lalu bertanya tentang peluang mengikuti program serupa.",
    ],
    fakta: [
      ["Tanggal", "Sabtu, 12 Desember 2026"],
      ["Program", "Synergy Exchange, Malaysia"],
      ["Penyelenggara", "HIMAPSI Unimal"],
    ],
    alt: "Tiga mahasiswa berbincang di meja kayu dengan latar dinding bata",
    url: asli("8249/berbagi-pengalaman-exchange-himapsi-unimal-motivasi-mahasiswa"),
  },
  {
    slug: "snpmb-2027",
    tanggal: "2026-12-15",
    rubrik: "Akademik",
    judul: "SNPMB 2027 perluas kesempatan masuk PTN",
    ringkasan: "Kuota siswa yang boleh ikut SNBP bertambah untuk sekolah berakreditasi B, C, dan lainnya. Nilai TKA kini menjadi syarat.",
    isi: [
      "Seleksi masuk perguruan tinggi negeri 2027 tetap lewat tiga jalur: SNBP, SNBT, dan seleksi mandiri. Rangkaiannya dimulai akhir Desember 2026.",
      "Kuota siswa yang berhak mendaftar SNBP berubah. Sekolah berakreditasi A tetap 40 persen, B menjadi 30 persen, sedangkan C dan lainnya menjadi 20 persen. Nilai lengkap Tes Kemampuan Akademik menjadi salah satu syarat pendaftaran.",
      "Panitia mengingatkan siswa memilih dengan matang, termasuk pilihan kedua. Peserta yang sudah lulus SNBP tidak bisa ikut UTBK-SNBT maupun seleksi mandiri di PTN mana pun pada tahun yang sama.",
    ],
    fakta: [
      ["Kuota SNBP", "A 40%, B 30%, C dan lainnya 20%"],
      ["Syarat baru", "Nilai lengkap Tes Kemampuan Akademik"],
      ["Jalur", "SNBP, SNBT, dan seleksi mandiri"],
    ],
    alt: "Panitia duduk di meja panjang saat konferensi pers peluncuran SNPMB 2027",
    url: asli("8248/snpmb-2027-perluas-kesempatan-masuk-ptn-panitia-tegaskan-sanksi-bagi-pelaku-kecurangan"),
  },
  {
    slug: "lingkungan",
    tanggal: "2026-12-15",
    rubrik: "Pengabdian",
    judul: "Himagrotek ajari siswa SD mencegah banjir",
    ringkasan: "Siswa SD Negeri 20 Sawang belajar menjaga saluran air dan menanam pohon bersama mahasiswa Agroekoteknologi.",
    isi: [
      "Kegiatan ini bagian dari program Mahasiswa Berdampak yang didanai Kementerian Pendidikan Tinggi, Sains, dan Teknologi. Mahasiswa menjelaskan hubungan antara sampah, saluran air yang tersumbat, dan banjir.",
      "Materinya dikemas sebagai kegiatan interaktif: menjaga kebersihan, merawat saluran air, serta menanam dan memelihara pohon. Tiga dosen mendampingi kegiatan ini, dengan dukungan LPPM Unimal.",
    ],
    fakta: [
      ["Tanggal", "Sabtu, 12 Desember 2026"],
      ["Tempat", "SD Negeri 20 Sawang, Aceh Utara"],
      ["Penyelenggara", "Himagrotek Unimal"],
    ],
    alt: "Siswa SD berseragam pramuka dan mahasiswa berjas hijau berfoto di halaman dengan latar pohon sawit",
    url: asli("8247/himagrotek-unimal-edukasi-siswa-sd-tentang-pelestarian-lingkungan-dan-pencegahan-banjir"),
    sorotan: true,
  },
  {
    slug: "man-1-aceh-utara",
    tanggal: "2026-12-09",
    rubrik: "Universitas",
    judul: "53 siswa MAN 1 Aceh Utara berkunjung ke Unimal",
    ringkasan: "Siswa kelas XII itu diterima di Gedung Rektorat Kampus Reuleut dan mengenal pilihan studi sampai program ke luar negeri.",
    isi: [
      "Rombongan disambut Wakil Rektor Bidang Akademik, Dr Azhari, bersama tim humas dan bagian akademik. Para siswa mendapat gambaran tentang kehidupan kampus dan peluang melanjutkan pendidikan.",
      "Azhari menjelaskan bahwa Unimal kini memiliki tujuh fakultas dengan sekitar 60 program studi dan sekitar 23 ribu mahasiswa. Ada juga program pertukaran ke perguruan tinggi mitra di Malaysia, Thailand, dan Pakistan.",
      "Ia berpesan agar siswa mulai mengasah bahasa asing sejak di sekolah menengah dan berani berkomunikasi di lingkungan yang lebih luas.",
    ],
    fakta: [
      ["Tanggal", "Rabu, 9 Desember 2026"],
      ["Tempat", "Gedung Rektorat, Kampus Reuleut"],
      ["Peserta", "53 siswa kelas XII"],
    ],
    alt: "Rombongan siswa MAN 1 Aceh Utara berfoto di lobi Gedung Rektorat Unimal",
    url: asli("8232/kunjungi-unimal-53-siswa-man-1-aceh-utara-kenali-dunia-perguruan-tinggi"),
    sorotan: true,
  },
];

/** Pengumuman resmi di unimal.ac.id dan pmb.unimal.ac.id, terbaru di atas. */
export const pengumuman: { tanggal: string; judul: string; url: string }[] = [
  {
    tanggal: "2026-12-22",
    judul: "Sistem kerja fleksibel bagi ASN pada libur nasional dan Tahun Baru 2027",
    url: "https://unimal.ac.id/layanan/dokumen/edaran/unimal-terapkan-sistem-kerja-fleksibel-bagi-asn-pada-libur-nasional-dan-tahun-baru-2027",
  },
  {
    tanggal: "2026-12-05",
    judul: "Jadwal pengambilan toga, gladi resik, dan pembagian nama wisudawan angkatan ke-40",
    url: "https://unimal.ac.id/layanan/pengumuman/wisuda",
  },
  {
    tanggal: "2026-11-15",
    judul: "Pendaftaran wisuda angkatan ke-40",
    url: "https://unimal.ac.id/layanan/berita/pengumuman-pendaftaran-wisuda-angkatan-ke-40-universitas-malikussaleh",
  },
  {
    tanggal: "2026-09-09",
    judul: "Penerima beasiswa KIP Kuliah dan ADik mahasiswa baru 2026",
    url: "https://unimal.ac.id/mahasiswa/beasiswa",
  },
];

export const foto = (b: Berita, kecil = false) => `/images/berita/${b.slug}${kecil ? "-kecil" : ""}.webp`;

export const kutipan = {
  teks: "Ukuran keberhasilan perguruan tinggi sesungguhnya terletak pada kemampuannya menghasilkan lulusan yang kompeten, berintegritas, adaptif terhadap perkembangan teknologi, serta mampu bersaing di tingkat nasional dan internasional",
  nama: "Dr. Baidhawi",
  jabatan: "Rektor Universitas Malikussaleh",
  sumber: berita[0],
};
