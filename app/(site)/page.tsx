import type { ComponentProps, ReactNode } from "react";
import Link from "next/link";
import Icon from "@/components/Icon";
import LocationBadge from "@/components/LocationBadge";
import Action from "@/components/home/Action";
import Cover from "@/components/home/Cover";
import { Hover, HoverArrow, HoverLine, HoverPhoto, Later, Line, Reveal, Rise, Roll, Unveil, Words } from "@/components/home/Motion";
import Panels from "@/components/home/Panels";
import Panorama, { type PanoramaPin } from "@/components/home/Panorama";
import { Drift, Progress, ReadAlong, Widen } from "@/components/home/Scroll";
import { h1, h2, stretch, tanggal, wrap } from "@/components/section";
import { berita, foto, kutipan } from "@/data/berita";
import { campus, fakultas, locations, sites, tourHref } from "@/data/campus";
import { rincian } from "@/data/prodi";
import pin from "@/data/pin.json";

type IconName = ComponentProps<typeof Icon>["name"];
const place = (id: string) => locations.find((l) => l.id === id)!;

const facts: { icon: IconName; lines: [string, string] }[] = [
  { icon: "pin", lines: [`${locations.length} lokasi`, "bernomor"] },
  { icon: "route", lines: [`${Object.values(sites).flatMap((s) => s.tourRoute).length} perhentian`, "rute tur"] },
  { icon: "layers", lines: ["Peta kampus", "2D dan 3D"] },
  { icon: "clock", lines: ["Kunjungan", campus.visitHours.split(",")[0]] },
];

const facilities: { id: string; icon: IconName; title: string; text: string }[] = [
  { id: "gku-c", icon: "lecture", title: "Ruang kuliah", text: "Gedung Kuliah Umum C, beberapa langkah dari simpang masuk" },
  { id: "lab-energi", icon: "flask", title: "Laboratorium", text: "Energi Terbarukan, di sisi timur kompleks Fakultas Teknik" },
  { id: "sport-center", icon: "ball", title: "Sarana olahraga", text: "Lapangan sepak bola dan area olahraga di sisi barat laut" },
  { id: "perpustakaan", icon: "book", title: "Perpustakaan", text: "Satu gedung dengan ruang kegiatan mahasiswa" },
];

const panoramaPins: PanoramaPin[] = [...new Set(pin.lebar.flatMap((shot) => Object.keys(shot)))].map((id) => ({
  id,
  name: place(id).name,
  badge: <LocationBadge id={id} />,
  href: tourHref(id),
}));

// Foto gedung dari unimal.ac.id.
const here = fakultas.filter((f) => f.building.campus === "bukit-indah");
const reuleut = fakultas.filter((f) => f.building.campus === "reuleut");

const history: { value: string; label: string }[] = [
  { value: "1969", label: "Tahun berdiri" },
  { value: "2001", label: "Menjadi universitas negeri" },
  { value: String(fakultas.length), label: "Fakultas" },
  { value: String(Object.values(rincian).filter((r) => r.peringkat === "Unggul").length), label: "Prodi terakreditasi Unggul" },
];

/** Beberapa program sarjana yang pertama, sisanya dihitung: Fakultas Teknik saja punya 17 program. */
const sebut = ({ prodi }: (typeof fakultas)[number]) => {
  const names = prodi.filter((p) => p.jenjang === "S1").slice(0, 4).map((p) => p.name);
  return names.join(", ") + (prodi.length > names.length ? `, dan ${prodi.length - names.length} program lainnya` : "");
};

/** Label bagian: nomor, garis emas, nama. Tanpa lingkaran, supaya tidak tertukar dengan nomor lokasi. */
function Label({ n, children }: { n: string; children: ReactNode }) {
  return (
    <Rise className="mb-6 flex items-center gap-4 text-sm">
      <span className="font-medium tabular-nums">{n}</span>
      <Line className="w-12 bg-gold" />
      <span className="opacity-75">{children}</span>
    </Rise>
  );
}

function Tanggal({ iso }: { iso: string }) {
  return (
    <time dateTime={iso} className="text-sm text-muted">
      {tanggal(iso)}
    </time>
  );
}

// Berita terbaru, didampingi dua sorotan.
const [utama, ...lainnya] = [...new Set([berita[0], ...berita.filter((b) => b.sorotan)])].slice(0, 3);

export default function Home() {
  return (
    <>
      <Progress />
      <Cover
        photo={
          <picture>
            <source media="(width < 64rem)" srcSet="/images/kampus/hero-kecil.webp" />
            <img
              src="/images/kampus/hero.webp"
              alt="Foto udara gedung Fakultas Hukum yang berpilar, dengan plaza bundar di depannya"
              width={1920}
              height={1201}
              fetchPriority="high"
              className="size-full object-cover lg:object-[70%_35%]"
            />
          </picture>
        }
      >
        <div className={`${wrap} pt-[42svh] lg:pt-32`}>
          {/* 9em: selalu tiga baris, jadi judul tetap di sisi gelap dan tidak menimpa gedung. */}
          <h1 className={`${h1} max-w-[9em]`}>
            <Words>Keliling kampus</Words> <Words className="text-gold">Unimal</Words> <Words>sebelum Anda datang</Words>
          </h1>
          <Line className="mt-8 w-24 bg-gold" />
          <Rise className="mt-8 max-w-md text-pretty text-white/85 sm:text-lg">
            Kenali Kampus Bukit Indah di Lhokseumawe dan Kampus Reuleut di Aceh Utara, lalu berkeliling keduanya dalam 3D
            langsung di browser
          </Rise>
          <Rise className="mt-10 flex flex-wrap items-center gap-3">
            <Action href="/tour" tone="gold" icon="walk" className="max-sm:grow">
              Mulai tur 3D
            </Action>
            <Action href="/peta" tone="glass" icon="pin" className="max-sm:grow">
              Lihat peta kampus
            </Action>
          </Rise>
        </div>
        <div className={`${wrap} mt-14 lg:mt-16`}>
          <Line className="bg-white/25" />
          <ul className="grid grid-cols-2 gap-x-6 gap-y-5 py-7 text-sm lg:grid-cols-4">
            {facts.map((f) => (
              <Rise as="li" key={f.icon} className="flex items-center gap-3">
                <Icon name={f.icon} className="size-6 shrink-0 text-gold" />
                <span>
                  <span className="block font-medium">{f.lines[0]}</span>
                  <span className="block text-white/75">{f.lines[1]}</span>
                </span>
              </Rise>
            ))}
          </ul>
        </div>
      </Cover>

      <Later>
        <section aria-labelledby="fasilitas-judul">
          <Reveal className={`${wrap} pt-24 lg:pt-36`}>
            <Label n="01">Fasilitas kampus</Label>
            <div className="grid items-end gap-x-16 gap-y-8 lg:grid-cols-[1.7fr_1fr]">
              <h2 id="fasilitas-judul" className={h2}>
                <Words>Fasilitas yang bisa Anda datangi di tur</Words>
              </h2>
              <Rise>
                <p className="text-pretty text-muted">
                  Setiap tempat punya nomor yang sama di peta dan di tur 3D, lengkap dengan keterangan dan rute jalan kakinya.
                </p>
                <Action href="/peta" tone="navy" className="mt-6">
                  Lihat semua fasilitas
                </Action>
              </Rise>
            </div>
          </Reveal>
          <Reveal className={`${wrap} mt-16 lg:mt-24`}>
            <ul className="grid gap-x-8 sm:grid-cols-2 lg:grid-cols-4">
              {facilities.map((f) => (
                <Rise as="li" key={f.id}>
                  <Hover className="relative h-full border-t border-line py-8">
                    <HoverLine className="-top-px left-0 h-0.5 w-full" />
                    <span className="flex items-start justify-between">
                      <Icon name={f.icon} className="size-10 text-accent" />
                      <LocationBadge id={f.id} />
                    </span>
                    <h3 className="mt-8 flex items-center gap-2 text-xl font-medium tracking-[-0.01em]">
                      <Link href={tourHref(f.id)} className={stretch}>
                        {f.title}
                      </Link>
                      <HoverArrow>
                        <Icon name="arrow" className="size-4 text-accent" />
                      </HoverArrow>
                    </h3>
                    <p className="mt-3 text-sm text-pretty text-muted">{f.text}</p>
                  </Hover>
                </Rise>
              ))}
            </ul>
          </Reveal>
          <Widen className="mt-16 lg:mt-20">
            <Panorama pins={panoramaPins} />
          </Widen>
        </section>
      </Later>

      <Later>
        <section aria-labelledby="fakultas-judul" className="py-24 lg:py-36">
          <Reveal className={wrap}>
            <Label n="02">Program studi</Label>
            <div className="grid items-end gap-x-16 gap-y-8 lg:grid-cols-[1.7fr_1fr]">
              <h2 id="fakultas-judul" className={h2}>
                <Words>Empat fakultas di Kampus Bukit Indah</Words>
              </h2>
              <Rise>
                <p className="text-pretty text-muted">
                  Tiga fakultas lainnya, yaitu Pertanian, Kedokteran, serta Keguruan dan Ilmu Pendidikan, punya gedung di Kampus Reuleut.
                </p>
                <Action href="/prodi" tone="line" className="mt-6">
                  Lihat semua program studi
                </Action>
              </Rise>
            </div>
          </Reveal>
          <Reveal className="mx-auto mt-14 max-w-6xl lg:mt-20">
            <Rise>
              <Panels
                panels={here.map((f) => ({
                  id: f.slug,
                  badge: <LocationBadge id={f.building.id} />,
                  title: f.name,
                  text: sebut(f),
                  image: `/images/kampus/${f.building.id}`,
                  href: `/prodi#${f.slug}`,
                }))}
              />
            </Rise>
          </Reveal>
        </section>
      </Later>

      <Later>
        <section id="reuleut" aria-labelledby="reuleut-judul" data-dark="" className="overflow-hidden bg-brand pb-24 text-white lg:pb-36">
          <Widen className="relative">
            <Drift className="mb-px h-[90svh] max-h-240 min-h-160 lg:h-[52vw]">
              <picture>
                <source media="(width < 40rem)" srcSet="/images/kampus/rektorat-kecil.webp" />
                <img src="/images/kampus/rektorat.webp" alt="Gedung Rektorat Sultan Malik Al Saleh di Kampus Reuleut dari udara, dengan kubah-kubah berwarna emas" width={1920} height={1106} loading="lazy" className="size-full object-cover object-top" />
              </picture>
            </Drift>
            <div className="absolute inset-0 bg-linear-to-t from-brand from-15% via-brand/75 via-45% to-transparent to-75%" />
            <Reveal className={`${wrap} absolute inset-x-0 bottom-0 pb-6 lg:pb-10`}>
              <Label n="03">Kampus Reuleut</Label>
              <div className="grid items-end gap-x-16 gap-y-6 lg:grid-cols-[1.7fr_1fr]">
                <h2 id="reuleut-judul" className={h2}>
                  <Words>Kampus utama di Reuleut, Aceh Utara</Words>
                </h2>
                <Rise>
                  <p className="text-pretty text-white/85">
                    Gedung Rektorat Sultan Malik Al Saleh dan auditorium tempat wisuda berada di sini, di Kecamatan Muara Batu.
                  </p>
                  <div className="mt-6 flex flex-wrap gap-3">
                    <Action href="/tour?kampus=reuleut" tone="gold" icon="walk">
                      Tur 3D Reuleut
                    </Action>
                    <Action href="/peta?kampus=reuleut" tone="glass" icon="pin">
                      Lihat peta
                    </Action>
                  </div>
                </Rise>
              </div>
            </Reveal>
          </Widen>
          <Reveal className={`${wrap} mt-16 lg:mt-24`}>
            <ul className="grid gap-x-6 gap-y-14 md:grid-cols-3">
              {reuleut.map((f, i) => (
                <li key={f.slug} className={["", "md:mt-16", "md:mt-32"][i]}>
                  <Hover className="relative">
                    <Unveil className="rounded-xl" delay={0.15 * i}>
                      <HoverPhoto src={`/images/kampus/${f.slug}.webp`} alt={`Foto udara gedung ${f.name}`} width={900} height={1125} loading="lazy" className={`aspect-4/3 w-full object-cover md:aspect-square ${["object-[50%_8%]", "object-[50%_25%]", "object-[50%_55%]"][i]}`} />
                    </Unveil>
                    <h3 className="mt-6 flex items-start justify-between gap-4 text-xl leading-snug font-medium tracking-[-0.01em] text-balance">
                      <Link href={`/prodi#${f.slug}`} className={stretch}>
                        {f.name}
                      </Link>
                      <span className="mt-1.5 text-gold">
                        <HoverArrow>
                          <Icon name="arrow" />
                        </HoverArrow>
                      </span>
                    </h3>
                    <p className="mt-2 text-sm text-pretty text-white/75">{sebut(f)}</p>
                  </Hover>
                </li>
              ))}
            </ul>
          </Reveal>
        </section>
      </Later>

      <Later>
        <section id="berita" aria-labelledby="berita-judul" className="bg-card py-24 lg:py-36">
          <Reveal className={wrap}>
            <Label n="04">Berita dan kegiatan</Label>
            <div className="flex flex-wrap items-end justify-between gap-x-16 gap-y-8">
              <h2 id="berita-judul" className={`${h2} max-w-2xl`}>
                <Words>Kabar kampus dari UnimalNews</Words>
              </h2>
              <Rise>
                <Action href="/berita" tone="line">
                  Lihat semua berita
                </Action>
              </Rise>
            </div>
          </Reveal>
          {/* Berita terbaru tampil besar, dua sorotan mendampingi. */}
          <Reveal className={`${wrap} mt-14 grid gap-x-12 gap-y-12 lg:mt-20 lg:grid-cols-[1.6fr_1fr]`}>
            <Hover className="relative">
              <Unveil className="rounded-xl">
                <HoverPhoto src={foto(utama)} srcSet={`${foto(utama, true)} 600w, ${foto(utama)} 1200w`} sizes="(width < 64rem) 100vw, 665px" alt={utama.alt} width={1108} height={720} loading="lazy" className="aspect-20/13 w-full object-cover" />
              </Unveil>
              <div className="mt-6">
                <Tanggal iso={utama.tanggal} />
                <h3 className="mt-2 font-display text-2xl leading-snug tracking-[-0.02em] lg:text-3xl">
                  <Link href={`/berita/${utama.slug}`} className={stretch}>
                    {utama.judul}
                  </Link>
                </h3>
                <p className="mt-3 max-w-xl text-pretty text-muted">{utama.ringkasan}</p>
                <span aria-hidden="true" className="mt-5 flex items-center gap-2 text-sm font-medium text-accent">
                  Baca selengkapnya
                  <HoverArrow>
                    <Icon name="arrow" />
                  </HoverArrow>
                </span>
              </div>
            </Hover>
            <ul className="flex flex-col gap-10">
              {lainnya.map((b, i) => (
                <li key={b.slug}>
                  <Hover className="relative">
                    <Unveil className="rounded-xl" delay={0.15 * (i + 1)}>
                      <HoverPhoto src={foto(b, true)} alt={b.alt} width={800} height={500} loading="lazy" className="aspect-2/1 w-full object-cover object-[50%_35%]" />
                    </Unveil>
                    <div className="mt-4">
                      <Tanggal iso={b.tanggal} />
                      <h3 className="mt-1 flex items-start justify-between gap-4 text-lg leading-snug font-medium text-balance">
                        <Link href={`/berita/${b.slug}`} className={stretch}>
                          {b.judul}
                        </Link>
                        <span className="mt-1 text-accent">
                          <HoverArrow>
                            <Icon name="arrow" />
                          </HoverArrow>
                        </span>
                      </h3>
                    </div>
                  </Hover>
                </li>
              ))}
            </ul>
          </Reveal>
        </section>
      </Later>

      <Later>
        <section aria-labelledby="tentang-judul" data-dark="" className="overflow-hidden bg-brand py-24 text-white lg:py-36">
          <Reveal className={wrap}>
            <Label n="05">Tentang Unimal</Label>
            <div className="grid items-end gap-x-16 gap-y-8 lg:grid-cols-[1.7fr_1fr]">
              <h2 id="tentang-judul" className={h2}>
                <Words>Universitas negeri di pesisir utara Aceh</Words>
              </h2>
              <Rise>
                <p className="text-pretty text-white/80">
                  Kampus Bukit Indah di Lhokseumawe dulunya kompleks perumahan karyawan ExxonMobil dan diserahkan ke Unimal pada 2009.
                </p>
                <Action href={campus.pmbUrl} tone="gold" className="mt-6">
                  Info pendaftaran
                </Action>
              </Rise>
            </div>
          </Reveal>
          <Reveal className={`${wrap} mt-16 lg:mt-24`}>
            <dl className="grid grid-cols-2 gap-x-8 gap-y-12 lg:grid-cols-4">
              {history.map((h) => (
                <div key={h.value} className="flex flex-col">
                  <Line className="bg-white/25" />
                  <dt className="order-last mt-4 text-sm text-pretty text-white/80">{h.label}</dt>
                  <dd className="mt-6 font-display text-[clamp(3rem,2rem+3.4vw,5rem)] tracking-[-0.04em]">
                    <Roll value={h.value} />
                  </dd>
                </div>
              ))}
            </dl>
          </Reveal>
          <figure className={`${wrap} mt-24 lg:mt-36`}>
            <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" className="-ml-1 size-12 text-gold">
              <path d="M10 6v2.5C7.8 9 6.7 10.3 6.6 12H10v6H4v-5.5C4 8.7 6.2 6.4 10 6Zm10 0v2.5c-2.2.5-3.3 1.8-3.4 3.5H20v6h-6v-5.5C14 8.7 16.2 6.4 20 6Z" />
            </svg>
            <ReadAlong className="mt-6 max-w-5xl text-[clamp(1.5rem,1rem+2vw,2.75rem)] leading-[1.3] font-medium tracking-[-0.02em]">{kutipan.teks}</ReadAlong>
            <figcaption className="mt-10 text-sm">
              <span className="block text-base font-medium">{kutipan.nama}</span>
              <span className="block text-white/75">{kutipan.jabatan}</span>
              <a href={kutipan.sumber.url} className="mt-3 inline-block text-gold underline underline-offset-4">
                UnimalNews, {tanggal(kutipan.sumber.tanggal)}
              </a>
            </figcaption>
          </figure>
        </section>
      </Later>
    </>
  );
}
