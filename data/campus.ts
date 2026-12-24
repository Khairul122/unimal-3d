// Satu-satunya sumber konten kampus. Dipakai scene 3D, tabrakan, denah, pencarian, dan halaman.
//
// Kampus Bukit Indah: Blang Pulo, Muara Satu, Lhokseumawe (bekas perumahan ExxonMobil).
// Kampus Reuleut: Muara Batu, Aceh Utara, sekitar 9 km di barat Bukit Indah.
// Bentuk dan posisi gedung dari OpenStreetMap (data/osm.ts, data/osm-reuleut.ts); nama gedung dari label Google Maps.
// Yang belum ada di OSM digambar dari citra satelit Google 2026 (perkiraan ±3–6 m) dan diberi keterangan di tempatnya.
// Jam layanan belum diverifikasi; cocokkan dengan humas Unimal sebelum rilis.
//
// Koordinat kedua kampus: 1 unit = 1 meter dari pusat poligon Kampus Bukit Indah di OSM, +x = timur, -z = utara.
// yaw 0 = menghadap utara; π/2 = barat; -π/2 = timur; π = selatan.
//
// Hanya boleh mengimpor data murni lewat path relatif supaya bisa dijalankan `node --test`.

import { roads } from "./jalan.ts";
import { campusAt, type CampusId } from "./kampus.ts";
import { osmAreas, osmBuildings, type OsmArea, type OsmBuilding, type OsmRoad, type Pt } from "./osm.ts";
import { osmBuildings as osmBuildingsReuleut } from "./osm-reuleut.ts";

export type { CampusId, Pt };
export type Category = "gerbang" | "akademik" | "layanan" | "ibadah" | "fasilitas" | "olahraga";
export type Pose = { x: number; z: number; yaw: number };
export type Box = { minX: number; minZ: number; maxX: number; maxZ: number };

/** Gaya bangunan sesuai foto lapangan; untuk area terbuka (h = 0) menentukan permukaan. */
export type Style =
  | "teknik" // gedung jurusan Teknik: 3 lantai, dinding kuning pucat, pita putih, atap pelana seng abu
  | "baru" // gedung baru: dinding putih, kaca biru, atap pelana abu muda
  | "modern" // gedung baru beratap datar
  | "merah" // dinding putih, atap pelana merah
  | "gelap" // dinding putih, atap pelana abu tua
  | "exxon" // bangunan satu lantai era ExxonMobil: dinding putih, atap perisai merah
  | "lama" // gedung kuliah lama Reuleut: 3 lantai, jendela lengkung, atap pelana coklat berteritis lebar
  | "kaca" // rumah kaca
  | "kanopi" // tempat parkir beratap
  | "lapangan"
  | "plaza";

/** Satu massa bangunan. h = 0 berarti area terbuka: digambar, bisa diinjak, tidak menghalangi. */
/** `y`: tinggi teras (m) bangunan tanpa nama, bila bukan dari kontur atau halaman di bawahnya. */
export type Block = { pts: Pt[]; h: number; style: Style; y?: number };

export type Location = {
  id: string; // slug unik di kedua kampus, dipakai di URL
  campus: CampusId;
  name: string;
  aliases?: string[]; // untuk pencarian
  category: Category;
  description: string;
  hours?: string;
  access?: string;
  prodi?: string[]; // ID dari `prodi`
  blocks?: Block[]; // tanpa blocks = titik (misalnya simpang masuk)
  view: Pose; // titik pandang kamera
  y?: number; // tinggi teras (m) bila kontur SRTM tidak cocok dengan foto
  interior?: {
    model: string;
    bounds: Box; // batas ruangan, koordinat lokal interior
    blocks?: Box[]; // perabot yang tidak boleh ditembus
    spawn: Pose;
    exit: Pose; // posisi di luar gedung setelah keluar
  };
};

export type Prodi = {
  id: string;
  name: string;
  jenjang: "D3" | "S1" | "Profesi" | "Spesialis" | "S2" | "S3";
  fakultas: string;
};

export const campus = {
  name: "Universitas Malikussaleh",
  shortName: "Unimal",
  address: "Kampus Bukit Indah, Jl. Irian No. 1, Blang Pulo, Kec. Muara Satu, Kota Lhokseumawe, Aceh 24353", // sumber: unimal.ac.id/profil/akademik/pusat-administrasi
  mapsUrl: "https://www.google.com/maps/search/?api=1&query=Universitas+Malikussaleh+Kampus+Bukit+Indah",
  website: "https://unimal.ac.id",
  pmbUrl: "https://pmb.unimal.ac.id", // situs penerimaan mahasiswa baru resmi, dicek Desember 2026
  phone: "+62 645 41373", // sumber: halaman kantor urusan internasional (oia.unimal.ac.id)
  fax: "+62 645 44450", // sumber: kaki halaman unimal.ac.id, juga email
  email: "humas@unimal.ac.id",
  pmb: { phone: "+62 813 8448 1402", email: "baakpsi@unimal.ac.id" }, // sumber: pmb.unimal.ac.id
  whatsapp: "", // nomor humas/PMB format 62xxx; tombol WhatsApp disembunyikan selama kosong
  visitHours: "Senin–Jumat, 08.00–16.00",
  // Akun resmi yang ditautkan dari beranda unimal.ac.id (Desember 2026)
  social: [
    { name: "YouTube", icon: "youtube", url: "https://www.youtube.com/@UnimalTV" },
    { name: "Instagram", icon: "instagram", url: "https://www.instagram.com/univ.malikussaleh/" },
    { name: "Facebook", icon: "facebook", url: "https://www.facebook.com/unimalnews" },
    { name: "X", icon: "x", url: "https://twitter.com/unimalN" },
  ] as const,
  reuleut: {
    address: "Kampus Reuleut, Cot Tengku Nie, Kec. Muara Batu, Kabupaten Aceh Utara, Aceh", // alamat utama di unimal.ac.id
    mapsUrl: "https://www.google.com/maps/search/?api=1&query=Universitas+Malikussaleh+Reuleut",
  },
  nearRadius: 15, // m dari badan gedung atau titik pandangnya
};

export const categoryLabel: Record<Category, string> = {
  gerbang: "Gerbang",
  akademik: "Akademik",
  layanan: "Layanan",
  ibadah: "Ibadah",
  fasilitas: "Fasilitas",
  olahraga: "Olahraga",
};

// Daftar resmi unimal.ac.id/layanan/dokumen/akreditasi, 21 Desember 2026. Peringkat dan daya tampungnya di data/prodi.ts.
export const prodi: Prodi[] = [
  { id: "teknik-sipil", name: "Teknik Sipil", jenjang: "S1", fakultas: "Fakultas Teknik" },
  { id: "teknik-mesin", name: "Teknik Mesin", jenjang: "S1", fakultas: "Fakultas Teknik" },
  { id: "teknik-industri", name: "Teknik Industri", jenjang: "S1", fakultas: "Fakultas Teknik" },
  { id: "teknik-kimia", name: "Teknik Kimia", jenjang: "S1", fakultas: "Fakultas Teknik" },
  { id: "teknik-elektro", name: "Teknik Elektro", jenjang: "S1", fakultas: "Fakultas Teknik" },
  { id: "arsitektur", name: "Arsitektur", jenjang: "S1", fakultas: "Fakultas Teknik" },
  { id: "informatika", name: "Teknik Informatika", jenjang: "S1", fakultas: "Fakultas Teknik" },
  { id: "sistem-informasi", name: "Sistem Informasi", jenjang: "S1", fakultas: "Fakultas Teknik" },
  { id: "teknik-material", name: "Teknik Material", jenjang: "S1", fakultas: "Fakultas Teknik" },
  { id: "teknik-logistik", name: "Teknik Logistik", jenjang: "S1", fakultas: "Fakultas Teknik" },
  { id: "teknik-lingkungan", name: "Teknik Lingkungan", jenjang: "S1", fakultas: "Fakultas Teknik" },
  { id: "perencanaan-wilayah-dan-kota", name: "Perencanaan Wilayah dan Kota", jenjang: "S1", fakultas: "Fakultas Teknik" },
  { id: "rekayasa-sistem-energi", name: "Rekayasa Sistem Energi", jenjang: "S1", fakultas: "Fakultas Teknik" },
  { id: "profesi-insinyur", name: "Profesi Insinyur", jenjang: "Profesi", fakultas: "Fakultas Teknik" },
  { id: "magister-teknik-energi-terbarukan", name: "Magister Teknik Energi Terbarukan", jenjang: "S2", fakultas: "Fakultas Teknik" },
  { id: "magister-teknologi-informasi", name: "Magister Teknologi Informasi", jenjang: "S2", fakultas: "Fakultas Teknik" },
  { id: "magister-teknik-sipil", name: "Magister Teknik Sipil", jenjang: "S2", fakultas: "Fakultas Teknik" },
  { id: "manajemen", name: "Manajemen", jenjang: "S1", fakultas: "Fakultas Ekonomi dan Bisnis" },
  { id: "akuntansi", name: "Akuntansi", jenjang: "S1", fakultas: "Fakultas Ekonomi dan Bisnis" },
  { id: "ekonomi-pembangunan", name: "Ekonomi Pembangunan", jenjang: "S1", fakultas: "Fakultas Ekonomi dan Bisnis" },
  { id: "ekonomi-syariah", name: "Ekonomi Syariah", jenjang: "S1", fakultas: "Fakultas Ekonomi dan Bisnis" },
  { id: "kewirausahaan", name: "Kewirausahaan", jenjang: "S1", fakultas: "Fakultas Ekonomi dan Bisnis" },
  { id: "magister-ilmu-manajemen", name: "Magister Ilmu Manajemen", jenjang: "S2", fakultas: "Fakultas Ekonomi dan Bisnis" },
  { id: "magister-ekonomi-pembangunan", name: "Magister Ekonomi Pembangunan", jenjang: "S2", fakultas: "Fakultas Ekonomi dan Bisnis" },
  { id: "magister-ilmu-akuntansi", name: "Magister Ilmu Akuntansi", jenjang: "S2", fakultas: "Fakultas Ekonomi dan Bisnis" },
  { id: "doktor-ilmu-manajemen", name: "Doktor Ilmu Manajemen", jenjang: "S3", fakultas: "Fakultas Ekonomi dan Bisnis" },
  { id: "ilmu-hukum", name: "Hukum", jenjang: "S1", fakultas: "Fakultas Hukum" },
  { id: "magister-hukum", name: "Magister Hukum", jenjang: "S2", fakultas: "Fakultas Hukum" },
  { id: "doktor-hukum", name: "Doktor Hukum", jenjang: "S3", fakultas: "Fakultas Hukum" },
  { id: "administrasi-publik", name: "Administrasi Publik", jenjang: "S1", fakultas: "Fakultas Ilmu Sosial dan Ilmu Politik" },
  { id: "ilmu-politik", name: "Ilmu Politik", jenjang: "S1", fakultas: "Fakultas Ilmu Sosial dan Ilmu Politik" },
  { id: "antropologi", name: "Antropologi", jenjang: "S1", fakultas: "Fakultas Ilmu Sosial dan Ilmu Politik" },
  { id: "ilmu-komunikasi", name: "Ilmu Komunikasi", jenjang: "S1", fakultas: "Fakultas Ilmu Sosial dan Ilmu Politik" },
  { id: "sosiologi", name: "Sosiologi", jenjang: "S1", fakultas: "Fakultas Ilmu Sosial dan Ilmu Politik" },
  { id: "administrasi-bisnis", name: "Administrasi Bisnis", jenjang: "S1", fakultas: "Fakultas Ilmu Sosial dan Ilmu Politik" },
  { id: "magister-administrasi-publik", name: "Magister Administrasi Publik", jenjang: "S2", fakultas: "Fakultas Ilmu Sosial dan Ilmu Politik" },
  { id: "magister-sosiologi", name: "Magister Sosiologi", jenjang: "S2", fakultas: "Fakultas Ilmu Sosial dan Ilmu Politik" },
  { id: "magister-ilmu-komunikasi", name: "Magister Ilmu Komunikasi", jenjang: "S2", fakultas: "Fakultas Ilmu Sosial dan Ilmu Politik" },
  { id: "ilmu-kelautan", name: "Ilmu Kelautan", jenjang: "S1", fakultas: "Fakultas Pertanian" },
  { id: "agroekoteknologi", name: "Agroekoteknologi", jenjang: "S1", fakultas: "Fakultas Pertanian" },
  { id: "akuakultur", name: "Akuakultur", jenjang: "S1", fakultas: "Fakultas Pertanian" },
  { id: "agribisnis", name: "Agribisnis", jenjang: "S1", fakultas: "Fakultas Pertanian" },
  { id: "bioteknologi", name: "Bioteknologi", jenjang: "S1", fakultas: "Fakultas Pertanian" },
  { id: "penyuluhan-pertanian", name: "Penyuluhan Pertanian", jenjang: "S1", fakultas: "Fakultas Pertanian" },
  { id: "magister-agroekoteknologi", name: "Magister Agroekoteknologi", jenjang: "S2", fakultas: "Fakultas Pertanian" },
  { id: "magister-agribisnis", name: "Magister Agribisnis", jenjang: "S2", fakultas: "Fakultas Pertanian" },
  { id: "diploma-keperawatan", name: "Diploma Keperawatan", jenjang: "D3", fakultas: "Fakultas Kedokteran" },
  { id: "pendidikan-dokter", name: "Kedokteran", jenjang: "S1", fakultas: "Fakultas Kedokteran" },
  { id: "psikologi", name: "Psikologi", jenjang: "S1", fakultas: "Fakultas Kedokteran" },
  { id: "profesi-dokter", name: "Profesi Dokter", jenjang: "Profesi", fakultas: "Fakultas Kedokteran" },
  { id: "spesialis-bedah", name: "Spesialis Bedah", jenjang: "Spesialis", fakultas: "Fakultas Kedokteran" },
  { id: "pendidikan-bahasa-indonesia", name: "Pendidikan Bahasa Indonesia", jenjang: "S1", fakultas: "Fakultas Keguruan dan Ilmu Pendidikan" },
  { id: "pendidikan-fisika", name: "Pendidikan Fisika", jenjang: "S1", fakultas: "Fakultas Keguruan dan Ilmu Pendidikan" },
  { id: "pendidikan-matematika", name: "Pendidikan Matematika", jenjang: "S1", fakultas: "Fakultas Keguruan dan Ilmu Pendidikan" },
  { id: "pendidikan-kimia", name: "Pendidikan Kimia", jenjang: "S1", fakultas: "Fakultas Keguruan dan Ilmu Pendidikan" },
  { id: "pendidikan-vokasional-teknik-mesin", name: "Pendidikan Vokasional Teknik Mesin", jenjang: "S1", fakultas: "Fakultas Keguruan dan Ilmu Pendidikan" },
  { id: "pendidikan-ilmu-pengetahuan-alam", name: "Pendidikan Ilmu Pengetahuan Alam", jenjang: "S1", fakultas: "Fakultas Keguruan dan Ilmu Pendidikan" },
  { id: "pendidikan-vokasional-rekayasa-elektro", name: "Pendidikan Vokasional Rekayasa Elektro", jenjang: "S1", fakultas: "Fakultas Keguruan dan Ilmu Pendidikan" },
  { id: "pendidikan-biologi", name: "Pendidikan Biologi", jenjang: "S1", fakultas: "Fakultas Keguruan dan Ilmu Pendidikan" },
  { id: "pendidikan-teknologi-informasi", name: "Pendidikan Teknologi Informasi", jenjang: "S1", fakultas: "Fakultas Keguruan dan Ilmu Pendidikan" },
  { id: "profesi-guru", name: "Profesi Guru", jenjang: "Profesi", fakultas: "Fakultas Keguruan dan Ilmu Pendidikan" },
];

const prodiOf = (fakultas: string) => prodi.filter((p) => p.fakultas === fakultas).map((p) => p.id);

const osm = (id: number): Pt[] => {
  const b = [...osmBuildings, ...osmBuildingsReuleut, ...osmAreas].find((b) => b.id === id);
  if (!b) throw new Error(`Way OSM ${id} tidak ada di data/osm*.ts; jalankan ulang scripts/import-osm.py`);
  return b.pts;
};

const rect = (minX: number, minZ: number, maxX: number, maxZ: number): Pt[] => [
  [minX, minZ],
  [maxX, minZ],
  [maxX, maxZ],
  [minX, maxZ],
];

/** Persegi panjang berpusat di (x, z), sisi `l` diputar `deg` derajat dari arah timur ke selatan. */
const slab = (x: number, z: number, l: number, w: number, deg: number): Pt[] => {
  const [c, s] = [Math.cos((deg * Math.PI) / 180), Math.sin((deg * Math.PI) / 180)];
  return [[-l, -w], [l, -w], [l, w], [-l, w]].map(([u, v]) => [x + (u * c - v * s) / 2, z + (u * s + v * c) / 2]);
};

const circle = (x: number, z: number, r: number, n = 24): Pt[] =>
  Array.from({ length: n }, (_, i) => [x + r * Math.cos((2 * Math.PI * i) / n), z + r * Math.sin((2 * Math.PI * i) / n)]);

export const centroid = (pts: Pt[]): Pt => [
  pts.reduce((s, p) => s + p[0], 0) / pts.length,
  pts.reduce((s, p) => s + p[1], 0) / pts.length,
];

const block = (pts: Pt[], h: number, style: Style): Block => ({ pts, h, style });

/**
 * Titik pandang otomatis: berdiri di jalan terdekat dari gedung, menghadap ke tengah gedung.
 * Untuk gedung besar mundur sampai seluruh badan gedung masuk pandangan.
 */
function viewOf(blocks: Block[]): Pose {
  const all = blocks.flatMap((b) => b.pts);
  const [cx, cz] = centroid(all);
  let best = { d: Infinity, x: cx, z: cz };
  for (const road of roads[campusAt(cx)]) {
    for (let i = 1; i < road.pts.length; i++) {
      const [ax, az] = road.pts[i - 1];
      const ex = road.pts[i][0] - ax;
      const ez = road.pts[i][1] - az;
      const t = Math.max(0, Math.min(1, ((cx - ax) * ex + (cz - az) * ez) / (ex * ex + ez * ez || 1)));
      const x = ax + t * ex;
      const z = az + t * ez;
      const d = Math.hypot(x - cx, z - cz);
      if (d < best.d) best = { d, x, z };
    }
  }
  const open = blocks.every((b) => b.h === 0);
  const radius = Math.max(...all.map(([x, z]) => Math.hypot(x - cx, z - cz)));
  const dist = open ? best.d : Math.max(best.d, radius + 10);
  const ux = (best.x - cx) / (best.d || 1);
  const uz = (best.z - cz) / (best.d || 1);
  const round = (v: number) => Math.round(v * 10) / 10;
  return { x: round(cx + ux * dist), z: round(cz + uz * dist), yaw: round(Math.atan2(ux, uz)) };
}

type Draft = Omit<Location, "view" | "campus"> & { view?: Pose };

const teknikRow = (id: string, name: string, osmId: number, prodiId: string, jurusan: string): Draft => ({
  id,
  name,
  aliases: [jurusan.toLowerCase(), `jurusan ${jurusan.toLowerCase()}`],
  category: "akademik",
  description: `Gedung jurusan tiga lantai di deretan gedung Teknik sepanjang Jl. Batam: ruang kuliah dan ruang dosen Jurusan ${jurusan}.`,
  prodi: [prodiId],
  blocks: [block(osm(osmId), 11, "teknik")],
});

const hukum = osm(1454824738);

/** Batang setebal `w` dari (u0, v0) ke (u1, v1) di kompleks voli, tenis, dan basket: meter ke timur dan selatan dari tengah lapangan tenis. */
const diLapangan = (u0: number, v0: number, u1: number, v1: number, w = 0.2): Pt[] => {
  const [u, v, c, s] = [(u0 + u1) / 2, (v0 + v1) / 2, Math.cos(-0.1466), Math.sin(-0.1466)]; // sumbunya serong 8,4° ke utara
  return slab(-147.3 + u * c - v * s, 46.5 + u * s + v * c, Math.hypot(u1 - u0, v1 - v0), w, (Math.atan2(v1 - v0, u1 - u0) * 180) / Math.PI - 8.4);
};
// Pagar kawat dari citra satelit dan foto 2019-2026. Celah di antaranya pintu; letak pintunya sebagian perkiraan.
const pagarLapangan = [
  [-10, -37.6, 12.5, -37.6], [-10, -37.6, -10, -19], [12.5, -37.6, 12.5, -24], [12.5, -21.6, 12.5, -19], // voli
  [-15.8, -19, 9, -19], [11.4, -19, 15.8, -19], [-15.8, 19, 11, 19], [13.4, 19, 15.8, 19], // batas voli-tenis dan tenis-basket
  [-15.8, -19, -15.8, 56.8], [-15.8, 56.8, 15.8, 56.8], [15.8, -19, 15.8, 26], [15.8, 28.4, 15.8, 47.4], [15.8, 49.8, 15.8, 56.8], // sisi barat, selatan, timur
].map(([u0, v0, u1, v1]) => block(diLapangan(u0, v0, u1, v1), 3.6, "modern"));

const bukitIndah: Draft[] = [
  {
    id: "gerbang",
    name: "Simpang masuk kampus",
    aliases: ["gerbang", "pintu masuk", "jalan masuk"],
    category: "gerbang",
    description:
      "Titik awal tur. Di simpang ini jalan dari arah utara dan Jl. Komplek Bukit Indah bertemu Jl. Sumatera, jalan utama yang membelah kampus ke arah selatan.",
    view: { x: -3, z: -265, yaw: 2.5 },
  },
  {
    id: "gku-c",
    name: "Gedung Kuliah Umum C",
    aliases: ["gku c", "gedung kuliah umum", "ruang kuliah"],
    category: "akademik",
    description: "Gedung kuliah bersama di ujung utara kampus, beberapa langkah dari simpang masuk.",
    blocks: [block(osm(1454824737), 11, "baru")],
  },
  {
    id: "dpr",
    name: "Di Bawah Pohon Rindang (DPR)",
    aliases: ["dpr", "tempat nongkrong", "pohon rindang"],
    category: "fasilitas",
    description: "Tempat mahasiswa berkumpul di bawah pepohonan, di antara Gedung Kuliah Umum C dan mushala.",
    view: { x: 38, z: -268, yaw: 0 },
  },
  {
    id: "mushala",
    name: "Mushala Kampus Bukit Indah",
    aliases: ["mushala", "musala", "mushola", "masjid", "ibadah"],
    category: "ibadah",
    description: "Mushala untuk salat berjamaah, di sisi Jl. Komplek Bukit Indah dekat simpang masuk.",
    blocks: [block(osm(1114781184), 4.5, "exxon")],
  },
  {
    id: "monumen",
    name: "Monumen Unimal Hebat",
    aliases: ["unimal hebat", "tugu", "monumen", "tempat foto"],
    category: "fasilitas",
    description:
      "Tulisan UNIMAL HEBAT dengan lambang universitas di bawah lengkung merah, di pulau jalan samping Gedung Aula Cut Meutia. Tempat berfoto pertama setelah masuk dari gerbang.",
    // Belum ada di OSM; letaknya dari pin Google Maps dan citra satelit (2026).
    blocks: [block([[-54.9, -174], [-54, -174.9], [-45.1, -166], [-46, -165.1]], 1.6, "baru")],
    view: { x: -41.4, z: -180.4, yaw: 2.44 },
  },
  {
    id: "aula",
    name: "Gedung Aula Cut Meutia",
    aliases: ["aula", "cut meutia", "auditorium", "gedung serbaguna"],
    category: "fasilitas",
    description: "Aula untuk seminar, pertemuan, dan acara kampus, di sisi Jl. Sumatera.",
    blocks: [block(osm(313177647), 9, "merah")],
  },
  {
    id: "rektorat",
    name: "Gedung Rektorat Bukit Indah",
    aliases: ["rektorat", "rektor", "administrasi"],
    category: "layanan",
    description:
      "Gedung administrasi universitas di Kampus Bukit Indah. Kompleks ini dulunya perumahan karyawan ExxonMobil dan diserahkan ke Unimal pada 2009.",
    blocks: [block(osm(356860046), 4, "exxon")],
  },
  {
    id: "pusat-bahasa",
    name: "Pusat Bahasa",
    aliases: ["bahasa", "language center"],
    category: "layanan",
    description: "Unit layanan bahasa universitas, bersebelahan dengan gedung rektorat.",
    blocks: [block(osm(356860050), 3.5, "exxon")],
  },
  {
    id: "ukm",
    name: "Sekretariat UKM",
    aliases: ["ukm", "organisasi", "ksr", "mapala", "umpal", "search"],
    category: "fasilitas",
    description:
      "Deretan sekretariat unit kegiatan mahasiswa, antara lain KSR PMI, UKM-PA UMPAL, dan UKM SEARCH, di sisi Jl. Sulawesi.",
    blocks: [356860076, 356860071, 356860074].map((id) => block(osm(id), 3.5, "exxon")),
  },
  {
    id: "lapangan-voli",
    name: "Lapangan voli, tenis, dan basket",
    aliases: ["voli", "tenis", "basket", "lapangan"],
    category: "olahraga",
    description: "Satu lapangan voli, dua lapangan tenis, dan dua lapangan basket berpagar di sisi Jl. Sumatera, di seberang gedung FISIP.",
    blocks: [...[302974311, 302974312, 302974313].map((id) => block(osm(id), 0, "lapangan")), ...pagarLapangan, block(diLapangan(0.15, 3.5, 0.15, 9.7, 1.5), 2.4, "modern")], // terakhir: bangku beratap di antara lapangan tenis
    view: { x: -179.7, z: 49.9, yaw: -1.5 },
  },
  {
    id: "sport-center",
    name: "Bukit Indah Sport Center",
    aliases: ["sport center", "sepak bola", "stadion", "olahraga"],
    category: "olahraga",
    description: "Lapangan sepak bola dan area olahraga kampus di sisi barat laut.",
    blocks: [block(osm(302974320), 0, "lapangan"), ...[slab(-132.4, -185.9, 7.4, 1.6, 41.8), slab(-188.5, -123.2, 7.4, 1.6, 41.8)].map((p) => block(p, 2.44, "modern"))], // dua gawang, dari citra satelit
    view: { x: -129.3, z: -109.8, yaw: 0.8 },
  },
  {
    id: "perpustakaan",
    name: "Gedung Perpustakaan dan Pusat Kegiatan",
    aliases: ["perpustakaan", "perpus", "pustaka", "library", "pusat kegiatan"],
    category: "fasilitas",
    description: "Gedung baru di sisi barat kampus yang menggabungkan perpustakaan dan ruang kegiatan mahasiswa.",
    blocks: [block(osm(1454824735), 14, "baru")],
    view: { x: -211, z: -55, yaw: 1.75 }, // dari timur, menara bertuliskan nama gedung
  },
  {
    id: "kewirausahaan",
    name: "Gedung Program Studi Kewirausahaan",
    aliases: ["kewirausahaan", "entrepreneurship"],
    category: "akademik",
    description: "Gedung Program Studi Kewirausahaan, bersebelahan dengan Gedung Perpustakaan dan Pusat Kegiatan.",
    prodi: ["kewirausahaan"],
    blocks: [block(osm(1454824736), 11, "baru")],
    view: { x: -210, z: -42, yaw: 2 }, // dari timur laut, sirip tinggi di ujung gedung dan kerawang di sisinya
  },
  {
    id: "fisip",
    name: "Fakultas Ilmu Sosial dan Ilmu Politik",
    aliases: ["fisip", "sosial", "politik"],
    category: "akademik",
    description: "Gedung FISIP beratap merah di sisi barat kampus, berbagi plaza dengan gedung perpustakaan dan kewirausahaan.",
    prodi: prodiOf("Fakultas Ilmu Sosial dan Ilmu Politik"),
    blocks: [block(osm(1454824733), 11, "merah")],
    view: { x: -220, z: 52, yaw: 1.92 }, // dari timur, muka gedung
  },
  {
    id: "feb",
    name: "Fakultas Ekonomi dan Bisnis",
    aliases: ["feb", "ekonomi", "bisnis"],
    category: "akademik",
    description: "Gedung FEB di sisi barat daya kompleks gedung baru, dekat gedung FISIP.",
    prodi: prodiOf("Fakultas Ekonomi dan Bisnis"),
    blocks: [block(osm(1454824734), 11, "baru")],
    view: { x: -366, z: 53, yaw: -2.8 }, // dari utara, muka gedung
  },
  {
    id: "rku-a",
    name: "Ruang Kuliah Umum A",
    aliases: ["rku a", "ruang kuliah umum"],
    category: "akademik",
    description: "Gedung ruang kuliah bersama di sisi barat Jl. Batam.",
    blocks: [block(osm(539336230), 8, "baru")],
  },
  teknikRow("teknik-mesin", "Gedung Teknik Mesin", 313177654, "teknik-mesin", "Teknik Mesin"),
  teknikRow("teknik-kimia", "Gedung Teknik Kimia", 313177651, "teknik-kimia", "Teknik Kimia"),
  teknikRow("teknik-industri", "Gedung Teknik Industri", 313177649, "teknik-industri", "Teknik Industri"),
  { ...teknikRow("teknik-elektro", "Gedung Teknik Elektro", 313177646, "teknik-elektro", "Teknik Elektro"), view: { x: -31.8, z: 386.4, yaw: 0.2 } },
  {
    id: "perpustakaan-ft",
    name: "Perpustakaan Fakultas Teknik",
    aliases: ["perpustakaan teknik", "ruang baca teknik"],
    category: "fasilitas",
    description: "Perpustakaan khusus Fakultas Teknik di deretan gedung jurusan sepanjang Jl. Batam.",
    blocks: [block(osm(356860072), 3.5, "exxon")],
  },
  teknikRow("lab-sipil", "Laboratorium Teknik Sipil", 313177650, "teknik-sipil", "Teknik Sipil"),
  teknikRow("teknik-informatika", "Gedung Teknik Informatika", 313177652, "informatika", "Teknik Informatika"),
  {
    id: "fakultas-teknik",
    name: "Fakultas Teknik",
    aliases: ["ft", "teknik", "dekanat teknik"],
    category: "akademik",
    description:
      "Kompleks gedung baru Fakultas Teknik di timur deretan gedung jurusan, dengan bangunan utama beratap abu-abu dan beberapa gedung pendukung beratap merah.",
    prodi: prodiOf("Fakultas Teknik"),
    view: { x: 91, z: 294, yaw: -0.42 }, // dari pelataran tengah, menghadap dekanat dan auditorium
    // Belum ada di OSM; diukur dari citra satelit Google (2026).
    blocks: [
      block([[89, 244.1], [102.1, 232.9], [135.6, 271.9], [122.2, 283.1]], 14, "baru"),
      block(rect(105, 275, 135.6, 319.3), 14, "baru"),
      block(rect(64.5, 308, 104, 324.8), 7, "baru"),
      block(rect(74.3, 243, 88, 280), 7, "baru"),
      block(rect(92.4, 298.4, 104.9, 308.1), 5, "modern"),
      block(rect(142, 270.5, 150, 294.2), 4, "merah"),
      block(rect(139.2, 295.6, 147.3, 320.7), 4, "merah"),
      block(rect(151.7, 266.4, 162, 315.1), 4, "merah"),
      block([[90.5, 250], [103.5, 265.5], [103.5, 297], [89.5, 297], [89.5, 281]], 0, "plaza"),
    ],
  },
  {
    id: "lab-energi",
    name: "Laboratorium Energi Terbarukan",
    aliases: ["energi terbarukan", "lab energi"],
    category: "akademik",
    description: "Gedung laboratorium beratap gelap di sisi timur kompleks Fakultas Teknik.",
    blocks: [
      block(rect(181.5, 258, 212.2, 274.7), 8, "gelap"),
      block(rect(176, 274.7, 205.2, 309.5), 8, "gelap"),
      block(rect(178.7, 309.5, 202.4, 327.6), 8, "gelap"),
    ],
  },
  {
    id: "fakultas-hukum",
    name: "Fakultas Hukum",
    aliases: ["fh", "hukum", "faculty of law"],
    category: "akademik",
    description:
      "Gedung bergaya klasik dengan serambi empat kolom, dua sayap beratap putih, dan plaza bundar di depannya, di sisi timur kampus dekat Jl. Jawa.",
    prodi: prodiOf("Fakultas Hukum"),
    blocks: [block(hukum, 12, "modern"), block(circle(254.5, 82.7, 14), 0, "plaza")],
    view: { x: 230, z: 90, yaw: -1.3 }, // dari barat, plaza bundar di depan gedung
  },
];

const reuleut: Draft[] = [
  {
    id: "gerbang-reuleut",
    name: "Gerbang Kampus Reuleut",
    aliases: ["gerbang", "gapura", "pintu masuk", "jalan masuk"],
    category: "gerbang",
    description:
      "Gapura putih di atas dua jalur Jl. Cot Teungku Nie, bertuliskan Selamat Datang di Universitas Malikussaleh. Titik awal tur di Reuleut.",
    // Belum ada di OSM: tiga pasang tiang dari citra satelit, tingginya dari foto.
    blocks: [slab(-8467.1, -3347.6, 1.8, 4, 11.7), slab(-8458.2, -3345.8, 2.4, 4, 11.7), slab(-8449.3, -3344, 1.8, 4, 11.7)].map((p) => block(p, 7, "modern")),
    view: { x: -8453.4, z: -3370, yaw: 2.94 },
  },
  {
    id: "tugu",
    name: "Tugu Bundaran Reuleut",
    aliases: ["tugu", "bundaran", "monumen"],
    category: "fasilitas",
    description:
      "Tugu putih dengan lambang universitas di kakinya, di tengah bundaran. Dari sini jalan bercabang ke fakultas di barat dan ke gedung rektorat di selatan.",
    // Belum ada di OSM; letaknya di tengah bundaran, ukurannya dari foto.
    blocks: [block(circle(-8473.7, -3272.7, 3.2, 12), 14, "modern"), block(circle(-8473.7, -3272.7, 9), 0, "plaza")],
    view: { x: -8468.5, z: -3303, yaw: 2.97 },
  },
  {
    id: "taman-kita",
    name: "Taman Unimal Rumah Kita",
    aliases: ["unimal rumah kita", "rumah kita", "taman", "tempat foto"],
    category: "fasilitas",
    description: "Papan kayu bertuliskan Unimal Rumah Kita di antara batu putih berujung runcing, dengan bedeng bunga di depannya. Letaknya di sudut barat laut bundaran.",
    // Belum ada di OSM; dari citra satelit, digeser 4 m ke luar supaya tidak menimpa jalan lingkar.
    blocks: [block(slab(-8488, -3304.6, 10.4, 1.2, -33.5), 2.8, "modern"), block(circle(-8485.4, -3296.8, 3.4), 0, "plaza")],
    view: { x: -8478.9, z: -3296.3, yaw: 0.81 },
  },
  {
    id: "aula-sultan",
    name: "Aula Sultan dan Perpustakaan",
    aliases: ["aula", "aula sultan", "perpustakaan", "perpus", "pustaka", "kepegawaian"],
    category: "fasilitas",
    description: "Aula beratap limas merah dengan menara kecil di keempat sudutnya, di timur bundaran. Perpustakaan Kampus Reuleut ada di gedung yang sama.",
    blocks: [block(osm(319142592), 10, "merah")],
    view: { x: -8414, z: -3288, yaw: -1.63 }, // dari barat, serambi perpustakaan
  },
  {
    id: "kantor-pusat",
    name: "Kantor Pusat Administrasi",
    aliases: ["biro akademik", "bagian umum", "kantor bagian umum", "rektorat lama", "administrasi"],
    category: "layanan",
    description:
      "Kompleks kantor satu lantai berdinding kuning dan beratap genteng cokelat merah di selatan bundaran, tempat Biro Akademik dan Bagian Umum. Serambi kendaraannya di sisi timur, berpilar oker.",
    blocks: [block(osm(428354021), 7, "merah")],
    view: { x: -8434, z: -3157, yaw: 1.57 }, // dari timur, serambi muka
  },
  {
    id: "auditorium",
    name: "Auditorium Tgk. Abdul Wahab Dahlawy",
    aliases: ["auditorium", "wisuda", "aula", "dahlawi"],
    category: "fasilitas",
    description: "Gedung wisuda universitas di sebelah gedung rektorat, pertama dipakai untuk wisuda pada 27–28 Juli 2024.",
    // Halaman parkir belakang dari citra satelit; pulau rumput dan kanstinnya di `halaman` (scripts/gedung_reuleut.py).
    blocks: [block(osm(1454824722), 15, "gelap"), block([[-8605.7, -2974.1], [-8542.6, -2951.4], [-8548.7, -2933.4], [-8612.2, -2954.8]], 0, "plaza")],
    view: { x: -8531, z: -3064, yaw: 2.79 }, // dari utara, gerbang berkubah
    y: 0.6,
  },
  {
    id: "rektorat-reuleut",
    name: "Gedung Rektorat Sultan Malik Al Saleh",
    aliases: ["rektorat", "rektor", "administrasi", "gedung malik al saleh"],
    category: "layanan",
    description:
      "Pusat administrasi universitas: dua sayap yang mengapit halaman dalam, menara tengah berkubah emas, dan menara-menara kecil di sepanjang sisinya. Rombongan tamu biasanya diterima di sini.",
    // Halaman parkir belakang dari citra satelit.
    blocks: [
      block(osm(1454824724), 12, "gelap"),
      block(
        [[-8723.3, -3043.1], [-8707.2, -3037.6], [-8711.6, -3026.1], [-8620.2, -2991.2], [-8626.9, -2971.4], [-8608.7, -2965.2], [-8610.1, -2961], [-8628.3, -2967.1], [-8630.6, -2960.5], [-8670.2, -2973.9], [-8667.6, -2981.5], [-8736.3, -3004.7]],
        0,
        "plaza",
      ),
    ],
    view: { x: -8625.5, z: -3109, yaw: 2.78 }, // dari utara, menara tengah
    y: 0.6, // halamannya menyambung rata ke auditorium dan parkir timur
  },
  {
    id: "masjid",
    name: "Masjid Sultan Malikussaleh",
    aliases: ["masjid", "mushala", "salat", "ibadah"],
    category: "ibadah",
    description: "Masjid kampus dua lantai dengan atap limas dan dinding kerawang bermotif bintang, di sisi Jl. Tgk. Abdul Wahab Dahlawy.",
    blocks: [block(osm(1454824721), 11, "merah")],
    view: { x: -8866.7, z: -3094, yaw: 2.8 }, // dari utara, tangga masuk
  },
  {
    id: "fkip",
    name: "Fakultas Keguruan dan Ilmu Pendidikan",
    aliases: ["fkip", "keguruan", "pendidikan", "guru"],
    category: "akademik",
    description: "Gedung baru FKIP di simpang Jl. Cot Teungku Nie dan Jl. Sultanah Nahrasiyah: dua sayap yang dihubungkan bangunan tengah.",
    prodi: prodiOf("Fakultas Keguruan dan Ilmu Pendidikan"),
    blocks: [block(osm(1454824725), 12, "baru")],
    view: { x: -9093, z: -3127, yaw: 1.57 }, // dari timur, muka gedung
  },
  {
    id: "fkip-lama",
    name: "Gedung Lama FKIP",
    aliases: ["fkip lama", "keguruan"],
    category: "akademik",
    description: "Dua gedung kuliah tiga lantai berjendela lengkung di utara gedung baru FKIP.",
    blocks: [319142576, 319142575].map((id) => block(osm(id), 11, "lama")),
    view: { x: -9094, z: -3190, yaw: 1.57 },
  },
  {
    id: "fakultas-kedokteran",
    name: "Fakultas Kedokteran",
    aliases: ["fk", "kedokteran", "dokter", "dekanat kedokteran"],
    category: "akademik",
    description: "Gedung dekanat dan kuliah Fakultas Kedokteran, berbentuk L mengapit taman, menghadap Jl. Rumah Sakit Unimal.",
    prodi: prodiOf("Fakultas Kedokteran"),
    blocks: [block(osm(1454824726), 12, "merah")],
    view: { x: -9312, z: -3107, yaw: -1.57 }, // dari barat, muka gedung
  },
  {
    id: "informatika-reuleut",
    name: "Gedung Jurusan Informatika",
    aliases: ["informatika", "jurusan informatika"],
    category: "akademik",
    description:
      "Gedung beratap merah di sisi selatan Jl. Sultanah Nahrasiyah, di Google Maps bertanda Jurusan Informatika. Gedung Teknik Informatika yang lain ada di Kampus Bukit Indah.",
    blocks: [block(osm(319142611), 8, "merah")],
    view: { x: -9187, z: -3082, yaw: 3.14 },
  },
  {
    id: "gku-d",
    name: "Gedung Kuliah Umum D",
    aliases: ["gku d", "gku", "gedung kuliah umum", "ruang kuliah"],
    category: "akademik",
    description: "Gedung kuliah bersama, kembaran Gedung Kuliah Umum C di Bukit Indah, dengan teras berundak di depannya.",
    // Teras depan dan parkir barat dari citra satelit.
    blocks: [
      block(osm(1454824727), 11, "baru"),
      block(rect(-9383.5, -2956.5, -9339.5, -2944), 0, "plaza"),
      block(rect(-9425.5, -2998.8, -9399.3, -2960), 0, "plaza"),
    ],
    view: { x: -9358, z: -2923, yaw: 0.05 }, // dari selatan, muka gedung
  },
  {
    id: "fakultas-pertanian",
    name: "Fakultas Pertanian",
    aliases: ["fp", "pertanian", "agroekoteknologi", "agribisnis"],
    category: "akademik",
    description: "Gedung baru Fakultas Pertanian di ujung barat kampus, sebelah selatan Jl. Sultan Malik Az-Zahir.",
    prodi: prodiOf("Fakultas Pertanian"),
    blocks: [block(osm(1454824729), 11, "baru")],
    view: { x: -9445, z: -2912, yaw: 3.14 }, // dari utara, muka gedung
  },
  {
    id: "lab-pertanian",
    name: "Laboratorium Fakultas Pertanian",
    aliases: ["lab pertanian", "laboratorium", "rumah kaca"],
    category: "akademik",
    description: "Gedung laboratorium di timur gedung Fakultas Pertanian. Rumah kaca untuk praktikum berderet di belakangnya.",
    blocks: [block(osm(1454824728), 10, "gelap"), block(rect(-9378.3, -2901.5, -9342, -2886), 0, "plaza")],
    view: { x: -9364, z: -2916, yaw: 3.2 }, // dari utara, muka gedung
  },
  {
    id: "pertanian-a",
    name: "Gedung A Fakultas Pertanian",
    aliases: ["pertanian a", "gedung a", "pertanian lama"],
    category: "akademik",
    description: "Gedung kuliah tiga lantai di ujung selatan Jl. Meurah Silu, dengan jendela lengkung dan atap coklat berteritis lebar.",
    blocks: [block(osm(319142574), 11, "lama")],
    view: { x: -9100, z: -2923, yaw: 3.26 },
  },
  {
    id: "pertanian-b",
    name: "Gedung B Fakultas Pertanian",
    aliases: ["pertanian b", "gedung b"],
    category: "akademik",
    description: "Gedung kuliah tiga lantai berdinding krem di barat Kantor Pusat Administrasi, dengan deret jendela berlengkung bulat di lantai dua.",
    blocks: [block(osm(319142578), 11, "lama")],
    view: { x: -8562, z: -3258, yaw: 3.14 },
  },
  {
    id: "psikologi-lama",
    name: "Gedung Psikologi",
    aliases: ["psikologi", "fk prodi psikologi"],
    category: "akademik",
    description: "Gedung dua lantai Program Studi Psikologi, Fakultas Kedokteran, di sisi selatan Jl. Cot Teungku Nie. Dindingnya hijau dan kuning, dengan serambi berkolom tinggi di kedua ujungnya.",
    prodi: ["psikologi"],
    blocks: [block(osm(319142567), 8, "modern")],
    view: { x: -8634, z: -3258, yaw: 3.14 },
  },
  {
    id: "psikologi",
    name: "Gedung Baru Psikologi",
    aliases: ["psikologi baru", "prodi psikologi"],
    category: "akademik",
    description: "Dua bangunan satu lantai berdinding kuning dan beratap marun milik Program Studi Psikologi, di timur auditorium.",
    prodi: ["psikologi"],
    blocks: [block(osm(1454824723), 5, "merah")],
    view: { x: -8367.4, z: -3014, yaw: 2.89 },
  },
  {
    id: "klinik",
    name: "Klinik Unimal",
    aliases: ["klinik", "kesehatan", "berobat"],
    category: "layanan",
    description: "Klinik kampus di sisi utara Jl. Cot Teungku Nie, di barat bundaran.",
    blocks: [block(osm(319142603), 4, "exxon"), block(osm(319142606), 4, "exxon")],
  },
  {
    id: "asrama",
    name: "Asrama Mahasiswa",
    aliases: ["asrama", "rusunawa", "rumah susun", "tempat tinggal"],
    category: "fasilitas",
    description: "Rumah susun mahasiswa empat lantai dengan 72 kamar, empat tempat tidur di tiap kamar.", // sumber: unimal.ac.id/mahasiswa/rusunawa
    blocks: [block(slab(-8233, -3343, 61, 21, 8), 14, "merah")], // belum ada di OSM, dari citra satelit
    view: { x: -8230, z: -3292, yaw: 0.03 },
  },
  {
    id: "lapangan-reuleut",
    name: "Lapangan Voli Asrama",
    aliases: ["lapangan", "voli", "olahraga"],
    category: "olahraga",
    description: "Lapangan terbuka berpermukaan hijau dengan tepi merah di sisi barat asrama mahasiswa.",
    blocks: [block(slab(-8303, -3366, 0.3, 10, 97), 2.4, "modern"), block(slab(-8303, -3366, 26, 14, 97), 0, "lapangan")], // net dan lapangan, dari citra satelit
    view: { x: -8297, z: -3344, yaw: 0.27 },
  },
];

// Bangunan dan halaman Reuleut yang belum ada di OSM dan tidak bernama, dari citra satelit.
const tambahanReuleut: Block[] = [
  block([[-9264, -3053], [-9229, -3053.5], [-9226, -2959], [-9259, -2957.5]], 14, "baru"), // gedung baru di timur GKU D, belum selesai di citra
  // Dua bangunan layanan auditorium yang berdempetan: yang beratap merah menempel di dinding selatan dan sudut barat daya yang beratap datar.
  { ...block(slab(-8514.4, -2942, 19.5, 20.5, 18.5), 7.6, "modern"), y: 0.6 },
  { ...block([[-8531.16, -2939.65], [-8526.09, -2937.95], [-8526.96, -2935.34], [-8517.53, -2932.18], [-8519.70, -2925.69], [-8534.21, -2930.54]], 4.4, "merah"), y: 0.6 },
  block(slab(-8722.4, -2960.4, 6.7, 18, 18.7), 3.6, "gelap"), // dua bangunan layanan di ujung barat parkir selatan
  block(slab(-8711.1, -2953.7, 7, 13.5, 18.7), 3.6, "gelap"),
  block(slab(-8726.1, -3021.6, 6.4, 40.5, 18.7), 2.6, "gelap"), // atap panjang di parkir barat rektorat
  block(rect(-9329.3, -2853.2, -9319, -2832.4), 4, "modern"),
  block(rect(-9329.3, -2828.5, -9320.4, -2808.6), 3.5, "modern"),
  block(slab(-8441.5, -3342, 6, 3.4, 11.7), 3.2, "modern"), // pos jaga gerbang
  ...[-9381.3, -9356.7, -9331.9, -9307.8].map((x, i) => block(rect(x - 11.2, -2793 - 2 * i, x + 11.2, -2778.5 - 2 * i), 3.2, "kaca")),
  ...[rect(-9241.9, -3150.9, -9225.5, -3142.5), rect(-9222.6, -3136.7, -9218.2, -3099.5), rect(-9207.7, -3136.7, -9203.2, -3111.4)].map((p) => block(p, 2.6, "kanopi")),
];
/** `y`: tinggi teras halaman bila kontur SRTM di sana meleset dari foto. */
export type Area = OsmArea & { y?: number };
const halamanReuleut: Area[] = [
  { id: -1, kind: "parking", y: 0.6, pts: [[-8509.4, -3018.8], [-8472.8, -3006.4], [-8471.6, -3010], [-8455.5, -3004.6], [-8477.3, -2940], [-8530, -2957.9]] }, // parkir timur auditorium
  // Kontur SRTM di sini 6 m; di foto udara lerengnya dari jalan hanya belasan anak tangga.
  { id: -2, kind: "parking", y: 3.6, pts: [[-8722.8, -2972.7], [-8556.4, -2916.4], [-8563.2, -2896.2], [-8729.6, -2952.5]] }, // parkir selatan
  { id: -3, kind: "grass", pts: rect(-9258, -3136.7, -9228.5, -3114.4) }, // taman Fakultas Kedokteran
];

export type Site = {
  id: CampusId;
  name: string;
  short: string;
  bounds: Box; // sama dengan `region` di scripts/kampus.py
  origin: Pt; // titik nol geometri 3D: float32 di GPU kurang teliti untuk koordinat ribuan meter
  start: string; // id lokasi awal tur
  tourRoute: string[];
  locations: Location[];
  scenery: Block[]; // bangunan lain (di Bukit Indah kebanyakan rumah dan kantor era ExxonMobil): digambar dan ditabrak, tidak bisa diklik
  sceneryAreas: Area[];
  roads: OsmRoad[];
  solids: Pt[][]; // semua badan bangunan yang tidak bisa ditembus pemain
};

type Plan = Omit<Site, "locations" | "scenery" | "sceneryAreas" | "roads" | "solids">;
function site(plan: Plan, drafts: Draft[], buildings: OsmBuilding[], areas: OsmArea[], more: Block[] = [], looks: Record<number, [number, Style]> = {}): Site {
  const locations = drafts.map((l): Location => ({ ...l, campus: plan.id, view: l.view ?? viewOf(l.blocks ?? []) }));
  const claimed = new Set(locations.flatMap((l) => l.blocks?.map((b) => b.pts) ?? []));
  const scenery = buildings
    .filter((b) => !claimed.has(b.pts))
    .map((b) => {
      if (looks[b.id]) return block(b.pts, ...looks[b.id]);
      const [w, d] = [0, 1].map((k) => Math.max(...b.pts.map((p) => p[k])) - Math.min(...b.pts.map((p) => p[k])));
      return w * d > 900 ? block(b.pts, 7, "merah") : block(b.pts, (b.levels ?? 1) * 3.5, "exxon");
    })
    .concat(more);
  return {
    ...plan,
    locations,
    scenery,
    sceneryAreas: areas.filter((a) => !claimed.has(a.pts)),
    roads: roads[plan.id],
    solids: [...locations.flatMap((l) => l.blocks?.filter((b) => b.h > 0).map((b) => b.pts) ?? []), ...scenery.map((b) => b.pts)],
  };
}

export const sites: Record<CampusId, Site> = {
  "bukit-indah": site(
    {
      id: "bukit-indah",
      name: "Kampus Bukit Indah",
      short: "Bukit Indah",
      bounds: { minX: -420, minZ: -360, maxX: 340, maxZ: 540 },
      origin: [0, 0],
      start: "gerbang",
      tourRoute: ["gerbang", "gku-c", "dpr", "mushala", "monumen", "aula", "rektorat", "fakultas-hukum", "fakultas-teknik", "teknik-mesin", "perpustakaan", "fisip"],
    },
    bukitIndah,
    osmBuildings,
    osmAreas,
  ),
  reuleut: site(
    {
      id: "reuleut",
      name: "Kampus Reuleut",
      short: "Reuleut",
      bounds: { minX: -9510, minZ: -3400, maxX: -8180, maxZ: -2770 },
      origin: [-8845, -3085],
      start: "gerbang-reuleut",
      tourRoute: [
        "gerbang-reuleut",
        "tugu",
        "aula-sultan",
        "kantor-pusat",
        "auditorium",
        "rektorat-reuleut",
        "masjid",
        "fkip",
        "fakultas-kedokteran",
        "gku-d",
        "fakultas-pertanian",
        "lab-pertanian",
      ],
    },
    reuleut,
    osmBuildingsReuleut,
    halamanReuleut,
    tambahanReuleut,
    { 319142569: [11, "lama"], 1454824730: [11.6, "modern"], 1454824731: [7, "gelap"] }, // gedung kuliah lama; rangka beton yang belum selesai; balai beratap seng abu di utara aula
  ),
};
export const siteAt = (x: number) => sites[campusAt(x)];
export const locations: Location[] = Object.values(sites).flatMap((s) => s.locations);

/** Fakultas sesuai urutan kemunculan di `prodi`, beserta gedungnya. */
export const fakultas = [...new Set(prodi.map((p) => p.fakultas))].map((name) => ({
  name,
  slug: name.toLowerCase().replace(/[^a-z]+/g, "-"),
  prodi: prodi.filter((p) => p.fakultas === name),
  building: locations.find((l) => l.name === name)!,
}));

/** Nomor lokasi di denah dan daftar peta, mulai dari 1 di tiap kampus. */
export const locationNumber = (id: string) => {
  const { campus } = locations.find((l) => l.id === id)!;
  return sites[campus].locations.findIndex((l) => l.id === id) + 1;
};

export const tourHref = (locationId: string) => `/tour/?lokasi=${locationId}`;
