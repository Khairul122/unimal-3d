import type { Metadata } from "next";
import Link from "next/link";
import Action from "@/components/home/Action";
import Cover from "@/components/home/Cover";
import { Later, Line, Reveal, Rise, Words } from "@/components/home/Motion";
import { Progress } from "@/components/home/Scroll";
import Icon from "@/components/Icon";
import Quota from "@/components/prodi/Quota";
import Explorer, { type Faculty } from "@/components/prodi/Explorer";
import { h1, h2, telepon, wrap } from "@/components/section";
import { campus, fakultas, locations, prodi, sites, tourHref } from "@/data/campus";
import { peringkat, rincian, situsFakultas } from "@/data/prodi";

export const metadata: Metadata = {
  title: "Program studi",
  description: `${prodi.length} program studi Universitas Malikussaleh per fakultas, lengkap dengan peringkat akreditasi, nomor SK, daya tampung, dan gedungnya.`,
};

// Keterangan peringkat di layar kecil, tempat garisnya terlalu rapat untuk diberi label sendiri.
const notes: Record<(typeof peringkat)[number], string> = {
  Unggul: "Peringkat tertinggi",
  "Baik Sekali": "",
  Baik: "",
  Terakreditasi: "Termasuk akreditasi pertama",
  Minimum: "Program baru",
};

const faculties: Faculty[] = fakultas.map((f) => ({
  slug: f.slug,
  name: f.name,
  kampus: sites[f.building.campus].name,
  situs: situsFakultas[f.name],
  peta: tourHref(f.building.id),
  // Gedung selain gedung fakultas yang juga dipakai program ini, misalnya laboratorium.
  rows: f.prodi.map((p) => ({
    ...p,
    ...rincian[p.id],
    gedung: locations.filter((l) => l.prodi?.includes(p.id) && l.name !== f.name).map((l) => ({ name: l.name, href: tourHref(l.id) })),
  })),
}));

const jalur = [
  {
    nama: "SNBP",
    dasar: "Rapor dan prestasi",
    teks: "Diikuti siswa yang masuk kuota sekolahnya. Mulai 2027, nilai lengkap Tes Kemampuan Akademik ikut menjadi syarat. Peserta yang lulus tidak bisa ikut jalur lain di tahun yang sama.",
  },
  { nama: "SNBT", dasar: "Hasil UTBK", teks: "Seleksi nasional lewat ujian tulis berbasis komputer. Terbuka bagi yang belum lulus SNBP." },
  { nama: "Mandiri", dasar: "Seleksi oleh kampus", teks: "Pada 2025 Unimal memakai SMMPTN Barat, seleksi bersama perguruan tinggi negeri wilayah barat." },
];

export default function ProdiPage() {
  return (
    <>
      <Progress />
      <Cover
        compact
        photo={
          <picture>
            <source media="(width < 64rem)" srcSet="/images/kampus/gku-c-kecil.webp" />
            <img src="/images/kampus/gku-c.webp" alt="Foto udara Gedung Kuliah Umum C yang putih di tengah pepohonan" width={1920} height={1080} fetchPriority="high" className="size-full object-cover object-top lg:object-[50%_30%]" />
          </picture>
        }
      >
        <div className={`${wrap} pt-[34svh] pb-10 lg:pt-40 lg:pb-16`}>
          <h1 className={`${h1} max-w-[10em]`}>
            <Words>{`${prodi.length} program studi di ${fakultas.length} fakultas`}</Words>
          </h1>
          <Line className="mt-8 w-24 bg-gold" />
          <Rise className="mt-8 max-w-md text-pretty text-white/85 sm:text-lg">Cari menurut nama, jenjang, atau akreditasi, lalu buka tiap program untuk melihat rinciannya</Rise>
        </div>
      </Cover>

      <Explorer faculties={faculties} tiers={peringkat.map((name) => ({ name, note: notes[name] }))} jenjang={["D3", "S1", "Profesi", "Spesialis", "S2", "S3"]} />

      <Later>
        <section id="jalur-masuk" aria-labelledby="jalur-judul" className="bg-card py-24 lg:py-36">
          <Reveal className={`${wrap} grid items-end gap-x-16 gap-y-8 lg:grid-cols-[1.7fr_1fr]`}>
            <h2 id="jalur-judul" className={h2}>
              <Words>Tiga jalur masuk untuk jenjang sarjana</Words>
            </h2>
            <Rise>
              <p className="text-pretty text-muted">Jadwal dan syarat lengkap, termasuk pascasarjana dan profesi, ada di situs penerimaan mahasiswa baru.</p>
              <Action href={campus.pmbUrl} tone="navy" className="mt-6">
                Info pendaftaran
              </Action>
            </Rise>
          </Reveal>
          <div className={`${wrap} mt-16 grid gap-x-16 gap-y-16 lg:mt-24 lg:grid-cols-[1.4fr_1fr]`}>
            <Reveal>
              {jalur.map((j) => (
                <div key={j.nama}>
                  <Line className="bg-ink/25" />
                  <Rise className="grid gap-x-8 gap-y-3 py-8 sm:grid-cols-[11rem_1fr]">
                    <div>
                      <h3 className="font-display text-3xl tracking-[-0.03em]">{j.nama}</h3>
                      <p className="mt-1 text-sm text-accent">{j.dasar}</p>
                    </div>
                    <p className="text-pretty text-muted">{j.teks}</p>
                  </Rise>
                </div>
              ))}
            </Reveal>
            <Reveal className="self-start rounded-xl bg-surface p-6 sm:p-8">
              <Rise>
                <h3 className="text-lg font-medium text-pretty">Berapa siswa yang boleh mendaftar SNBP 2027?</h3>
                <p className="mt-2 text-sm text-muted">Bagian siswa terbaik di tiap sekolah, menurut akreditasi sekolah</p>
              </Rise>
              <Quota
                rows={[
                  { label: "Akreditasi A", value: 40 },
                  { label: "Akreditasi B", value: 30 },
                  { label: "C dan lainnya", value: 20 },
                ]}
              />
              <Rise className="mt-6 text-sm">
                <Link href="/berita/snpmb-2027" className="inline-flex min-h-11 items-center gap-1.5 font-medium text-accent underline-offset-4 hover:underline">
                  Baca aturan SNPMB 2027
                  <Icon name="arrow" />
                </Link>
              </Rise>
              <Rise as="ul" className="mt-4 border-t border-line pt-4 text-sm">
                <li>
                  <a href={telepon(campus.pmb.phone)} className="flex min-h-11 items-center gap-3 underline-offset-4 hover:underline">
                    <Icon name="phone" className="size-[18px] text-accent" />
                    {campus.pmb.phone}, kontak PMB
                  </a>
                </li>
                <li>
                  <a href={`mailto:${campus.pmb.email}`} className="flex min-h-11 items-center gap-3 underline-offset-4 hover:underline">
                    <Icon name="mail" className="size-[18px] text-accent" />
                    {campus.pmb.email}
                  </a>
                </li>
              </Rise>
            </Reveal>
          </div>
        </section>
      </Later>
    </>
  );
}
