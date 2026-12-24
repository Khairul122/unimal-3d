import type { Metadata } from "next";
import Link from "next/link";
import Action from "@/components/home/Action";
import Cover from "@/components/home/Cover";
import { Hover, HoverArrow, HoverLine, HoverPhoto, Later, Line, Reveal, Rise, Unveil, Words } from "@/components/home/Motion";
import { Progress } from "@/components/home/Scroll";
import Icon from "@/components/Icon";
import Arrival from "@/components/kunjungan/Arrival";
import Faq from "@/components/kunjungan/Faq";
import Request from "@/components/kunjungan/Request";
import Walk, { type Stop } from "@/components/kunjungan/Walk";
import LocationBadge from "@/components/LocationBadge";
import Map2D from "@/components/Map2D";
import { h1, h2, stretch, telepon, wrap } from "@/components/section";
import { campus, fakultas, locationNumber, sites, tourHref, type CampusId, type Pt } from "@/data/campus";
import { antarkampus } from "@/data/kedatangan";
import { meters, minutes } from "@/lib/geo";
import { findRoute } from "@/lib/route";

export const metadata: Metadata = {
  title: "Kunjungan kampus",
  description: "Cara menuju Kampus Bukit Indah dan Kampus Reuleut, rute jalan kaki di dalam kampus, dan permohonan kunjungan rombongan ke Universitas Malikussaleh.",
};

const short = (name: string) => name.replace("Fakultas ", "");
const di = (id: CampusId) => fakultas.filter((f) => f.building.campus === id).map((f) => short(f.name)).join(", ");

const kampus = [
  {
    nama: "Kampus Reuleut",
    foto: "rektorat",
    alt: "Gedung Rektorat Sultan Malik Al Saleh yang berkubah emas, dari udara",
    alamat: campus.reuleut.address,
    peta: campus.reuleut.mapsUrl,
    fakultas: di("reuleut"),
    teks: "Rektorat, auditorium, dan rumah susun mahasiswa. Rombongan sekolah biasanya diterima di sini. Bisa dijelajahi dulu lewat tur 3D.",
  },
  {
    nama: "Kampus Bukit Indah",
    foto: "hero",
    alt: "Gedung Fakultas Hukum yang berpilar putih dengan plaza bundar di depannya, dari udara",
    alamat: campus.address,
    peta: campus.mapsUrl,
    fakultas: di("bukit-indah"),
    teks: "Kawasan bekas perumahan ExxonMobil dengan jalan yang rindang. Bisa dijelajahi dulu lewat tur 3D.",
  },
];

// Tautan Google Maps dari beranda unimal.ac.id.
const lain = [
  { nama: "Kampus Lancang Garam", teks: "Jl. Teungku Chik Ditiro No. 26, Lhokseumawe. Tempat UPT Bimbingan Karier dan Kewirausahaan", href: "https://www.google.com/maps/search/?api=1&query=5.1824387,97.147134" },
  { nama: "GOR ACC Cunda", teks: "Gedung olahraga universitas di Cunda, Lhokseumawe", href: "https://www.google.com/maps/search/?api=1&query=5.1696083,97.1319034" },
];

// Rute tur dihitung di server lewat jaringan jalan kampus, dari perhentian ke perhentian.
const { bounds: b, locations, tourRoute } = sites["bukit-indah"];
const places = tourRoute.map((id) => locations.find((l) => l.id === id)!);
const at = (l: (typeof places)[number]): Pt => [l.view.x, l.view.z];
const legs = places.slice(1).map((l, i) => findRoute(at(places[i]), at(l))!);
const total = legs.reduce((n, r) => n + r.m, 0);
const stops: Stop[] = places.map((l, i) => ({
  id: l.id,
  nomor: locationNumber(l.id),
  badge: <LocationBadge id={l.id} />,
  name: l.name,
  text: l.description,
  href: tourHref(l.id),
  at: i ? legs[i - 1].to.p : legs[0].from.p,
  leg: !i ? "Titik mulai" : legs[i - 1].m < 30 ? "Bersebelahan dengan perhentian sebelumnya" : `${meters(legs[i - 1].m)} dari perhentian sebelumnya`,
  done: legs.slice(0, i).reduce((n, r) => n + r.m, 0) / total,
}));

const faq = [
  {
    q: "Kampus mana yang perlu saya datangi?",
    a: (
      <p>
        Tergantung fakultasnya. Kampus Bukit Indah menaungi {di("bukit-indah")}. Kampus Reuleut menaungi {di("reuleut")}, dan juga tempat rektorat. Fakultas tiap program studi ada di <Link href="/prodi">halaman program studi</Link>.
      </p>
    ),
  },
  {
    q: "Kapan sebaiknya datang?",
    a: (
      <p>
        Jam layanan di hari kerja: {campus.visitHours}. Jadwalnya bisa berubah saat libur semester dan hari besar, jadi pastikan dulu lewat <a href={telepon(campus.phone)}>{campus.phone}</a> atau <a href={`mailto:${campus.email}`}>{campus.email}</a>.
      </p>
    ),
  },
  {
    q: "Bisakah mengunjungi dua kampus dalam sehari?",
    a: (
      <p>
        Bisa. Jarak keduanya {antarkampus.km.toLocaleString("id-ID")} km, sekitar {antarkampus.menit} menit dengan mobil.
      </p>
    ),
  },
  {
    q: "Apakah rombongan sekolah diterima?",
    a: (
      <p>
        Ya. Pada 9 Desember 2026, misalnya, <Link href="/berita/man-1-aceh-utara">53 siswa MAN 1 Aceh Utara</Link> diterima di Gedung Rektorat. Kirim permohonan ke humas lebih dulu lewat <a href="#ajukan">formulir di atas</a>.
      </p>
    ),
  },
  {
    q: "Apakah ada asrama mahasiswa?",
    a: (
      <p>
        Ada rumah susun mahasiswa di Kampus Reuleut: empat lantai, 72 kamar, empat tempat tidur di tiap kamar. Keterangannya di <a href="https://unimal.ac.id/mahasiswa/rusunawa">situs Unimal</a>.
      </p>
    ),
  },
  {
    q: "Ke mana bertanya soal pendaftaran?",
    a: (
      <p>
        Ke panitia penerimaan mahasiswa baru di <a href={telepon(campus.pmb.phone)}>{campus.pmb.phone}</a> atau <a href={`mailto:${campus.pmb.email}`}>{campus.pmb.email}</a>. Jadwalnya ada di <a href={campus.pmbUrl}>situs PMB</a>.
      </p>
    ),
  },
];

export default function KunjunganPage() {
  return (
    <>
      <Progress />
      <Cover
        compact
        photo={
          <picture>
            <source media="(width < 64rem)" srcSet="/images/kampus/perpustakaan-kecil.webp" />
            <img src="/images/kampus/perpustakaan.webp" alt="Foto udara gedung perpustakaan dan pusat kegiatan dengan jalan yang mengelilinginya" width={1920} height={1080} fetchPriority="high" className="size-full object-cover lg:object-[50%_60%]" />
          </picture>
        }
      >
        <div className={`${wrap} pt-[34svh] pb-10 lg:pt-40 lg:pb-16`}>
          <h1 className={`${h1} max-w-[10em]`}>
            <Words>Datang langsung ke kampus Unimal</Words>
          </h1>
          <Line className="mt-8 w-24 bg-gold" />
          <Rise className="mt-8 max-w-md text-pretty text-white/85 sm:text-lg">Pilih kampusnya, lihat jalannya, lalu kirim permohonan kunjungan untuk rombongan Anda</Rise>
          <Rise className="mt-8 flex flex-wrap gap-3">
            <Action href="#ajukan" tone="gold" icon="mail" className="max-sm:grow">
              Ajukan kunjungan
            </Action>
            <Action href="#rute" tone="glass" icon="route" className="max-sm:grow">
              Cara menuju kampus
            </Action>
          </Rise>
        </div>
      </Cover>

      <Later>
        <section id="rute" aria-labelledby="rute-judul" data-dark="" className="overflow-hidden bg-brand py-20 text-white target:shadow-none lg:py-32">
          <Reveal className={wrap}>
            <h2 id="rute-judul" className={`${h2} max-w-3xl`}>
              <Words>Dari bandara atau terminal ke kampus</Words>
            </h2>
            <Rise className="mt-12 lg:mt-20">
              <Arrival />
            </Rise>
          </Reveal>
        </section>
      </Later>

      <Later>
        <section aria-labelledby="kampus-judul" className="py-24 lg:py-36">
          <Reveal className={wrap}>
            <h2 id="kampus-judul" className={`${h2} max-w-3xl`}>
              <Words>Dua kampus utama, tujuh fakultas</Words>
            </h2>
          </Reveal>
          <Reveal className={`${wrap} mt-14 grid gap-x-12 gap-y-16 lg:mt-20 lg:grid-cols-[1.25fr_1fr]`}>
            {kampus.map((k, i) => (
              <Hover key={k.nama} className={`relative ${i ? "lg:mt-32" : ""}`}>
                <Unveil className="rounded-xl" delay={0.15 * i}>
                  <HoverPhoto src={`/images/kampus/${k.foto}-kecil.webp`} srcSet={`/images/kampus/${k.foto}-kecil.webp 760w, /images/kampus/${k.foto}.webp 1920w`} sizes="(width < 64rem) 100vw, 620px" alt={k.alt} width={1920} height={1106} loading="lazy" className="aspect-4/3 w-full object-cover" />
                </Unveil>
                <h3 className="mt-6 flex items-center justify-between gap-4 font-display text-2xl tracking-[-0.02em] lg:text-3xl">
                  <a href={k.peta} className={stretch}>
                    {k.nama}
                  </a>
                  <span className="text-accent">
                    <HoverArrow>
                      <Icon name="pin" className="size-6" />
                    </HoverArrow>
                  </span>
                </h3>
                <p className="mt-3 text-pretty text-muted">{k.teks}</p>
                <dl className="mt-5 text-sm">
                  {[
                    ["Alamat", k.alamat.replace(/^Kampus [^,]+, /, "")],
                    ["Fakultas", k.fakultas],
                  ].map(([label, value]) => (
                    <div key={label} className="grid grid-cols-[5.5rem_1fr] gap-4 border-t border-line py-3">
                      <dt className="text-muted">{label}</dt>
                      <dd className="text-pretty">{value}</dd>
                    </div>
                  ))}
                </dl>
              </Hover>
            ))}
          </Reveal>
          <Reveal className={`${wrap} mt-16 lg:mt-24`}>
            <Rise>
              <h3 className="text-lg font-medium">Lokasi Unimal lainnya</h3>
            </Rise>
            <ul className="mt-4 border-t border-ink/25">
              {lain.map((l) => (
                <Rise as="li" key={l.nama}>
                  <Hover className="relative grid items-center gap-x-8 gap-y-1 border-b border-line py-5 pr-10 sm:grid-cols-[16rem_1fr]">
                    <HoverLine className="-bottom-px left-0 h-0.5 w-full" />
                    <a href={l.href} className={`font-medium ${stretch}`}>
                      {l.nama}
                    </a>
                    <p className="text-sm text-pretty text-muted">{l.teks}</p>
                    <span className="absolute top-1/2 right-0 -translate-y-1/2 text-accent">
                      <Icon name="external" className="size-5" />
                    </span>
                  </Hover>
                </Rise>
              ))}
            </ul>
          </Reveal>
        </section>
      </Later>

      <Later>
        <section aria-labelledby="jalan-judul" className="bg-card py-24 lg:py-36">
          <Reveal className={`${wrap} grid items-end gap-x-16 gap-y-6 lg:grid-cols-[1.7fr_1fr]`}>
            <h2 id="jalan-judul" className={h2}>
              <Words>Berkeliling Bukit Indah dengan jalan kaki</Words>
            </h2>
            <Rise className="text-pretty text-muted">
              {stops.length} perhentian sepanjang {meters(total)}, sekitar {minutes(total, "jalan")} menit berjalan tanpa berhenti
            </Rise>
          </Reveal>
          <div className={`${wrap} mt-12 lg:mt-20`}>
            <Walk
              map={<Map2D numbers={false} className="size-full" />}
              viewBox={`${b.minX} ${b.minZ} ${b.maxX - b.minX} ${b.maxZ - b.minZ}`}
              path={`M${legs.flatMap((r) => r.pts).map((p) => p.map((v) => v.toFixed(1)).join(" ")).join(" ")}`}
              stops={stops}
            />
          </div>
        </section>
      </Later>

      <Later>
        <section id="ajukan" aria-labelledby="ajukan-judul" className="py-24 target:shadow-none lg:py-36">
          <Reveal className={`${wrap} grid items-end gap-x-16 gap-y-6 lg:grid-cols-[1.7fr_1fr]`}>
            <h2 id="ajukan-judul" className={h2}>
              <Words>Ajukan kunjungan rombongan</Words>
            </h2>
            <Rise className="text-pretty text-muted">Isi datanya, suratnya tersusun sendiri dan siap dikirim ke humas dari email Anda</Rise>
          </Reveal>
          <div className={`${wrap} mt-12 lg:mt-20`}>
            <Request email={campus.email} whatsapp={campus.whatsapp} />
          </div>
        </section>
      </Later>

      <Later>
        <section aria-labelledby="tanya-judul" className="border-t border-line bg-card py-24 lg:py-36">
          <Reveal className={`${wrap} grid gap-x-16 gap-y-10 lg:grid-cols-[1fr_1.7fr]`}>
            <h2 id="tanya-judul" className={`${h2} lg:sticky lg:top-28 lg:self-start`}>
              <Words>Yang sering ditanyakan</Words>
            </h2>
            <Faq items={faq} />
          </Reveal>
        </section>
      </Later>
    </>
  );
}
