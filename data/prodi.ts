// Rincian tiap program studi untuk halaman /prodi. Hanya diimpor di server, supaya tidak ikut ke bundel peta dan tur.
//
// Peringkat, nomor SK, dan masa berlaku: unimal.ac.id/layanan/dokumen/akreditasi (daftar per 21 Desember 2026).
// Daya tampung 2025: pmb.unimal.ac.id/jalur-masuk (SNBP dan SMMPTN Barat).
// `tentang` adalah gambaran umum bidang ilmunya, ditulis untuk situs ini, bukan kutipan kurikulum Unimal.

/** Dari yang tertinggi. "Minimum" berarti izin pembukaan baru terbit, belum dinilai. */
export const peringkat = ["Unggul", "Baik Sekali", "Baik", "Terakreditasi", "Minimum"] as const;
export type Peringkat = (typeof peringkat)[number];

export type Rincian = {
  tentang: string;
  peringkat: Peringkat;
  sk: string;
  berlaku?: string; // sampai tanggal ini
  snbp?: number; // daya tampung 2025
  smmptn?: number;
};

export const rincian: Record<string, Rincian> = {
  "teknik-sipil": { tentang: "Merancang dan membangun gedung, jalan, jembatan, dan bangunan air", peringkat: "Unggul", sk: "0830/SK/LAM Teknik/AS/XII/2024", berlaku: "20 Desember 2029", snbp: 165, smmptn: 33 },
  "teknik-mesin": { tentang: "Mesin, energi, manufaktur, dan material, dari perancangan sampai perawatannya", peringkat: "Unggul", sk: "0820/SK/LAM Teknik/AS/XII/2026", berlaku: "20 Desember 2029", snbp: 150, smmptn: 30 },
  "teknik-industri": { tentang: "Merancang sistem kerja yang efisien, dari rantai pasok sampai mutu produksi", peringkat: "Terakreditasi", sk: "0861/SK/LAM Teknik/AS/XII/2026", berlaku: "20 Desember 2031", snbp: 125, smmptn: 25 },
  "teknik-kimia": { tentang: "Mengolah bahan mentah menjadi produk lewat proses kimia yang aman dan hemat energi", peringkat: "Unggul", sk: "0109/SK/LAM Teknik/AS/IV/2026", berlaku: "20 April 2031", snbp: 125, smmptn: 25 },
  "teknik-elektro": { tentang: "Pembangkitan listrik, elektronika, kendali, dan telekomunikasi", peringkat: "Baik Sekali", sk: "0151/SK/LAM Teknik/AS/XII/2022", berlaku: "20 Desember 2027", snbp: 100, smmptn: 20 },
  "arsitektur": { tentang: "Merancang bangunan dan ruang yang layak huni, kuat, dan sesuai lingkungannya", peringkat: "Baik Sekali", sk: "3540/SK/BAN-PT/Ak-PPJ/S/VI/2022", berlaku: "26 April 2027", snbp: 75, smmptn: 15 },
  "informatika": { tentang: "Pemrograman, algoritma, jaringan, dan kecerdasan buatan", peringkat: "Unggul", sk: "103/SK/LAM-INFOKOM/Ak/S/VII/2026", berlaku: "31 Juli 2031", snbp: 148, smmptn: 29 },
  "sistem-informasi": { tentang: "Merancang sistem digital yang menjawab kebutuhan organisasi dan bisnis", peringkat: "Baik Sekali", sk: "035/SK/LAM-INFOKOM/Ak/S/XII/2022", berlaku: "12 Desember 2027", snbp: 100, smmptn: 20 },
  "teknik-material": { tentang: "Sifat, pembuatan, dan pengujian logam, polimer, keramik, dan komposit", peringkat: "Baik", sk: "1896/SK/BAN-PT/Ak/S/V/2023", berlaku: "23 Mei 2028", snbp: 50, smmptn: 10 },
  "teknik-logistik": { tentang: "Mengatur pergudangan, transportasi, dan aliran barang", peringkat: "Baik", sk: "0168/SK/LAM Teknik/AS/XII/2022", berlaku: "20 Desember 2027", snbp: 50, smmptn: 10 },
  "teknik-lingkungan": { tentang: "Pengolahan air dan limbah serta pengendalian pencemaran", peringkat: "Terakreditasi", sk: "0170/SK/LAM Teknik/PB.AS/IV/2026" },
  "perencanaan-wilayah-dan-kota": { tentang: "Menata ruang kota dan wilayah, dari permukiman sampai transportasi", peringkat: "Terakreditasi", sk: "222/SK/BAN-PT/Ak.P/2.0/S1/V/2026", berlaku: "25 Mei 2028" },
  "rekayasa-sistem-energi": { tentang: "Merancang dan mengelola sistem energi, termasuk energi terbarukan", peringkat: "Minimum", sk: "1386/B/O/2026" },
  "profesi-insinyur": { tentang: "Pendidikan profesi bagi sarjana teknik untuk memperoleh gelar insinyur", peringkat: "Baik", sk: "0382/SK/LAM Teknik/PB.PI/VII/2025", berlaku: "6 Juli 2027" },
  "magister-teknik-energi-terbarukan": { tentang: "Kajian lanjut energi surya, angin, biomassa, dan sumber terbarukan lain", peringkat: "Unggul", sk: "0242/SK/LAM Teknik/AM/IV/2025", berlaku: "20 April 2030" },
  "magister-teknologi-informasi": { tentang: "Kajian lanjut sistem cerdas, data, dan rekayasa teknologi informasi", peringkat: "Baik", sk: "009/SK/LAM-INFOKOM/Ak.P/M/XII/2022", berlaku: "5 Desember 2027" },
  "magister-teknik-sipil": { tentang: "Kajian lanjut struktur, geoteknik, transportasi, dan sumber daya air", peringkat: "Unggul", sk: "0306/SK/LAM Teknik/AM/VIII/2026", berlaku: "20 Agustus 2029" },
  "manajemen": { tentang: "Pemasaran, keuangan, operasi, dan sumber daya manusia", peringkat: "Unggul", sk: "1584/DE/A.5/AR.10/IX/2024", berlaku: "22 Oktober 2029", snbp: 200, smmptn: 40 },
  "akuntansi": { tentang: "Mencatat, memeriksa, dan membaca laporan keuangan", peringkat: "Unggul", sk: "852/DE/A.5/AR.10/XI/2023", berlaku: "1 November 2028", snbp: 155, smmptn: 31 },
  "ekonomi-pembangunan": { tentang: "Pertumbuhan, kemiskinan, dan kebijakan ekonomi daerah serta negara", peringkat: "Baik Sekali", sk: "801/DE/A.5/AR.10/X/2023", berlaku: "13 Oktober 2028", snbp: 140, smmptn: 28 },
  "ekonomi-syariah": { tentang: "Ekonomi, perbankan, dan keuangan menurut prinsip syariah", peringkat: "Unggul", sk: "2902/DE/A.5/AR.10/IX/2025", berlaku: "29 September 2030", snbp: 103, smmptn: 20 },
  "kewirausahaan": { tentang: "Merintis, menguji, dan mengembangkan usaha sendiri", peringkat: "Unggul", sk: "84/DE/A.5/LAMEMBA-U/XI/2026", berlaku: "6 November 2031", snbp: 60, smmptn: 12 },
  "magister-ilmu-manajemen": { tentang: "Kajian lanjut strategi, keuangan, pemasaran, dan organisasi", peringkat: "Baik Sekali", sk: "796/DE/A.5/AR.10/X/2023", berlaku: "13 Oktober 2028" },
  "magister-ekonomi-pembangunan": { tentang: "Kajian lanjut perencanaan dan kebijakan pembangunan", peringkat: "Unggul", sk: "335/DE/A.5/LAMEMBA.U/X/2026", berlaku: "9 Oktober 2031" },
  "magister-ilmu-akuntansi": { tentang: "Kajian lanjut akuntansi, audit, dan tata kelola", peringkat: "Baik Sekali", sk: "1383/DE/A.5/AR.10/VII/2024", berlaku: "19 Juli 2029" },
  "doktor-ilmu-manajemen": { tentang: "Penelitian mandiri untuk mengembangkan ilmu manajemen", peringkat: "Minimum", sk: "1301/B/O/2026" },
  "ilmu-hukum": { tentang: "Hukum pidana, perdata, tata negara, dan internasional", peringkat: "Unggul", sk: "5149/SK/BAN-PT/SURV-BDG/S/VIII/2022", berlaku: "28 Desember 2026", snbp: 275, smmptn: 55 },
  "magister-hukum": { tentang: "Kajian lanjut hukum dan penerapannya", peringkat: "Unggul", sk: "7531/SK/BAN-PT/Ak/M/IX/2025", berlaku: "9 September 2030" },
  "doktor-hukum": { tentang: "Penelitian mandiri untuk mengembangkan ilmu hukum", peringkat: "Terakreditasi", sk: "223/SK/BAN-PT/Ak.P/2.0/S3/V/2026", berlaku: "25 Mei 2028" },
  "administrasi-publik": { tentang: "Mengelola kebijakan, pelayanan, dan organisasi pemerintahan", peringkat: "Baik Sekali", sk: "5496/SK/BAN-PT/Ak/S/VIII/2024", berlaku: "19 Agustus 2029", snbp: 175, smmptn: 35 },
  "ilmu-politik": { tentang: "Kekuasaan, pemilu, partai, dan proses pengambilan kebijakan", peringkat: "Unggul", sk: "158/AK.03.05/2026", berlaku: "12 Agustus 2030", snbp: 100, smmptn: 20 },
  "antropologi": { tentang: "Kebudayaan manusia, dipelajari langsung di tengah masyarakatnya", peringkat: "Baik Sekali", sk: "255/SK/BAN-PT/Ak.KP/S/II/2025", berlaku: "24 Mei 2027", snbp: 50, smmptn: 10 },
  "ilmu-komunikasi": { tentang: "Jurnalistik, kehumasan, periklanan, dan media digital", peringkat: "Unggul", sk: "127/AK.03.05/2026", berlaku: "18 November 2030", snbp: 175, smmptn: 35 },
  "sosiologi": { tentang: "Hubungan, kelompok, dan perubahan dalam masyarakat", peringkat: "Unggul", sk: "6471/SK/BAN-PT/Ak/S/X/2024", berlaku: "22 Oktober 2029", snbp: 103, smmptn: 20 },
  "administrasi-bisnis": { tentang: "Menjalankan organisasi usaha, dari pemasaran sampai keuangan", peringkat: "Baik Sekali", sk: "612/DE/A.5/AR.10/VIII/2023", berlaku: "16 Agustus 2028", snbp: 75, smmptn: 15 },
  "magister-administrasi-publik": { tentang: "Kajian lanjut kebijakan publik dan tata kelola pemerintahan", peringkat: "Unggul", sk: "5083/SK/BAN-PT/Ak/M/VII/2024", berlaku: "23 Juli 2029" },
  "magister-sosiologi": { tentang: "Kajian lanjut persoalan sosial dan pembangunan masyarakat", peringkat: "Unggul", sk: "5497/SK/BAN-PT/Ak/M/VIII/2024", berlaku: "19 Agustus 2029" },
  "magister-ilmu-komunikasi": { tentang: "Kajian lanjut media, komunikasi politik, dan komunikasi organisasi", peringkat: "Terakreditasi", sk: "018/AK.03.07/2026", berlaku: "1 Agustus 2027" },
  "ilmu-kelautan": { tentang: "Ekosistem, sumber daya, dan dinamika laut serta pesisir", peringkat: "Unggul", sk: "083/SK/LAMPTIP/Ak.U/S/XI/2026", berlaku: "2 November 2029", snbp: 50, smmptn: 10 },
  "agroekoteknologi": { tentang: "Budi daya tanaman, tanah, dan perlindungan tanaman yang berkelanjutan", peringkat: "Unggul", sk: "7296/SK/BAN-PT/Ak/S/VIII/2025", berlaku: "13 Agustus 2030", snbp: 150, smmptn: 30 },
  "akuakultur": { tentang: "Budi daya ikan, udang, dan biota air lain", peringkat: "Baik Sekali", sk: "7264/SK/BAN-PT/Ak/S/VIII/2025", berlaku: "13 Agustus 2030", snbp: 50, smmptn: 10 },
  "agribisnis": { tentang: "Usaha pertanian dari hulu ke hilir, termasuk pasar dan pembiayaannya", peringkat: "Unggul", sk: "8152/SK/BAN-PT/Ak/S/X/2025", berlaku: "28 Oktober 2030", snbp: 125, smmptn: 25 },
  "bioteknologi": { tentang: "Memanfaatkan makhluk hidup dan sel untuk pangan, kesehatan, dan industri", peringkat: "Terakreditasi", sk: "024/SK/LAMSAMA/Akred-M/S/IX/2026", berlaku: "23 Desember 2027" },
  "penyuluhan-pertanian": { tentang: "Mendampingi petani menerapkan teknologi dan cara usaha yang lebih baik", peringkat: "Minimum", sk: "945/B/O/2026" },
  "magister-agroekoteknologi": { tentang: "Kajian lanjut budi daya tanaman dan pengelolaan lahan", peringkat: "Baik Sekali", sk: "1983/SK/BAN-PT/Ak/M/V/2023", berlaku: "24 Mei 2028" },
  "magister-agribisnis": { tentang: "Kajian lanjut ekonomi, kebijakan, dan pengembangan usaha pertanian", peringkat: "Baik Sekali", sk: "7427/SK/BAN-PT/Ak/M/IX/2025", berlaku: "2 September 2030" },
  "diploma-keperawatan": { tentang: "Merawat pasien, dengan porsi praktik yang besar", peringkat: "Baik", sk: "0669/LAM-PTKes/Akr/Dip/IX/2024", berlaku: "12 September 2029", snbp: 50, smmptn: 10 },
  "pendidikan-dokter": { tentang: "Tahap akademik pendidikan dokter, dilanjutkan dengan program profesi", peringkat: "Baik Sekali", sk: "0359/LAM-PTKes/Akr/Sar/V/2023", berlaku: "25 Mei 2028", snbp: 47, smmptn: 43 },
  "psikologi": { tentang: "Perilaku, perkembangan, dan kesehatan mental manusia", peringkat: "Baik Sekali", sk: "7075/SK/BAN-PT/Ak/S/VII/2026", berlaku: "28 Juli 2031", snbp: 98, smmptn: 19 },
  "profesi-dokter": { tentang: "Tahap klinik di rumah sakit bagi sarjana kedokteran sebelum menjadi dokter", peringkat: "Baik Sekali", sk: "0360/LAM-PTKes/Akr/Pro/V/2023", berlaku: "25 Mei 2028" },
  "spesialis-bedah": { tentang: "Pendidikan lanjutan bagi dokter untuk menjadi dokter spesialis bedah", peringkat: "Minimum", sk: "163/B/O/2026" },
  "pendidikan-bahasa-indonesia": { tentang: "Menjadi guru bahasa dan sastra Indonesia", peringkat: "Unggul", sk: "1294/SK/LAMDIK/Ak/S/VII/2026", berlaku: "27 Februari 2031", snbp: 90, smmptn: 18 },
  "pendidikan-fisika": { tentang: "Menjadi guru fisika, dari konsep sampai praktikum", peringkat: "Unggul", sk: "1864/SK/LAMDIK/Ak/S/IX/2026", berlaku: "28 April 2031", snbp: 60, smmptn: 12 },
  "pendidikan-matematika": { tentang: "Menjadi guru matematika", peringkat: "Unggul", sk: "1358/SK/LAMDIK/Ak/S/VIII/2025", berlaku: "29 Juli 2030", snbp: 60, smmptn: 12 },
  "pendidikan-kimia": { tentang: "Menjadi guru kimia, termasuk pengelolaan laboratorium sekolah", peringkat: "Unggul", sk: "578/SK/LAMDIK/Ak/S/IV/2026", berlaku: "3 November 2030", snbp: 60, smmptn: 12 },
  "pendidikan-vokasional-teknik-mesin": { tentang: "Menjadi guru kejuruan teknik mesin", peringkat: "Unggul", sk: "301/SK/LAMDIK/Ak/S/II/2026", berlaku: "25 Agustus 2030", snbp: 30, smmptn: 6 },
  "pendidikan-ilmu-pengetahuan-alam": { tentang: "Menjadi guru IPA terpadu", peringkat: "Terakreditasi", sk: "1117/SK/LAMDIK/Ak-PSB/S/VI/2026", berlaku: "6 September 2028" },
  "pendidikan-vokasional-rekayasa-elektro": { tentang: "Menjadi guru kejuruan bidang elektro", peringkat: "Terakreditasi", sk: "1118/SK/LAMDIK/Ak-PSB/S/VI/2026", berlaku: "6 September 2028" },
  "pendidikan-biologi": { tentang: "Menjadi guru biologi, dari kelas sampai lapangan", peringkat: "Terakreditasi", sk: "1116/SK/LAMDIK/Ak-PSB/S/VI/2026", berlaku: "6 September 2028" },
  "pendidikan-teknologi-informasi": { tentang: "Menjadi guru informatika dan pengembang media belajar digital", peringkat: "Minimum", sk: "1194/B/O/2026" },
  "profesi-guru": { tentang: "Pendidikan profesi bagi sarjana untuk memperoleh sertifikat pendidik", peringkat: "Baik Sekali", sk: "1651/SK/LAMDIK/Ak/P/IX/2025", berlaku: "21 September 2030" },
};

/** Situs resmi tiap fakultas, ditautkan dari menu unimal.ac.id. */
export const situsFakultas: Record<string, string> = {
  "Fakultas Teknik": "https://teknik.unimal.ac.id",
  "Fakultas Ekonomi dan Bisnis": "https://feb.unimal.ac.id",
  "Fakultas Hukum": "https://law.unimal.ac.id",
  "Fakultas Ilmu Sosial dan Ilmu Politik": "https://fisip.unimal.ac.id",
  "Fakultas Pertanian": "https://fp.unimal.ac.id",
  "Fakultas Kedokteran": "https://fk.unimal.ac.id",
  "Fakultas Keguruan dan Ilmu Pendidikan": "https://fkip.unimal.ac.id",
};
