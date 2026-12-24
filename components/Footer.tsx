import type { ComponentProps, ReactNode } from "react";
import Link from "next/link";
import { beritaUrl } from "@/data/berita";
import { campus } from "@/data/campus";
import { Later, Line, Reveal, Rise } from "./home/Motion";
import Icon from "./Icon";
import Logo from "./Logo";
import { telepon, wrap } from "./section";

const u = campus.website.replace(/\/$/, "");

// Semua alamat diperiksa terbuka pada 24 Desember 2026. JDIH, portal, dan repositori belum ditautkan karena tidak bisa dibuka.
const columns: { title: string; items: [label: string, href: string][] }[] = [
  {
    title: "Profil",
    items: [
      ["Sejarah", `${u}/profil/tentang-unimal/sejarah`],
      ["Visi dan misi", `${u}/profil/tentang-unimal/visi-dan-misi`],
      ["Pimpinan universitas", `${u}/profil/struktur-unimal/pimpinan-universitas`],
      ["Berita", "/berita"],
      ["Kunjungan kampus", "/kunjungan"],
      ["Peta kampus", "/peta"],
      ["Tur 3D", "/tour"],
    ],
  },
  {
    title: "Akademik",
    items: [
      ["Program studi", "/prodi"],
      ["Penerimaan mahasiswa baru", campus.pmbUrl],
      ["Kalender akademik", `${u}/profil/akademik/kalender-akademik`],
      ["Akreditasi", `${u}/layanan/dokumen/akreditasi`],
      ["E-learning", "https://elearning.unimal.ac.id"],
      ["Perpustakaan", "https://pustaka.unimal.ac.id"],
      ["Penelitian dan pengabdian", "https://lppm.unimal.ac.id"],
    ],
  },
  {
    title: "Layanan publik",
    items: [
      ["Informasi publik (PPID)", `${u}/layanan/ppid-unimal`],
      ["Pengaduan masyarakat", `${beritaUrl}/index/pengaduan`],
      ["SP4N-LAPOR!", "https://www.lapor.go.id"],
      ["Laporan kinerja (SAKIP)", `${u}/layanan/sakip/laporan-kinerja`],
      ["Rusunawa", `${u}/mahasiswa/rusunawa`],
    ],
  },
  {
    title: "Tautan terkait",
    items: [
      ["Kemdiktisaintek", "https://kemdiktisaintek.go.id"],
      ["PDDikti", "https://pddikti.kemdiktisaintek.go.id"],
      ["SNPMB", "https://snpmb.id"],
      ["BAN-PT", "https://www.banpt.or.id"],
      ["UnimalNews", beritaUrl],
    ],
  },
];

const contact: { icon: ComponentProps<typeof Icon>["name"]; label: string; href?: string }[] = [
  { icon: "phone", label: campus.phone, href: telepon(campus.phone) },
  { icon: "copy", label: `Faks ${campus.fax}` },
  { icon: "mail", label: campus.email, href: `mailto:${campus.email}` },
];

const link = "underline decoration-transparent underline-offset-4 transition-colors hover:text-white hover:decoration-gold";

function To({ href, className = link, children }: { href: string; className?: string; children: ReactNode }) {
  const Tag = href.startsWith("/") ? Link : "a";
  return (
    <Tag href={href} className={className}>
      {children}
    </Tag>
  );
}

function Office({ title, address, href }: { title: string; address: string; href: string }) {
  return (
    <Rise>
      <h2 className="font-medium text-white">{title}</h2>
      <address className="mt-2 text-pretty not-italic">
        <a href={href} className={link}>
          {address.replace(/^Kampus [^,]+, /, "")}
        </a>
      </address>
    </Rise>
  );
}

/** Kaki situs instansi: identitas dan kementerian induk, alamat kantor, layanan publik, tautan terkait, atribusi. */
export default function Footer() {
  return (
    <footer data-dark="" className="overflow-hidden bg-black text-sm text-white/75">
      <Later>
        <Reveal className={`${wrap} pt-16 lg:pt-24`}>
          <Rise className="flex flex-wrap items-center justify-between gap-x-12 gap-y-8">
            <div className="flex items-center gap-5 text-white">
              <Logo className="h-20 lg:h-24" />
              <div>
                <p className="text-pretty text-white/80">Kementerian Pendidikan Tinggi, Sains, dan Teknologi</p>
                <p className="mt-1 font-display text-2xl tracking-[-0.02em] lg:text-4xl">Universitas Malikussaleh</p>
              </div>
            </div>
            <p className="flex items-center gap-3 text-white">
              <Icon name="medal" className="size-8 text-gold" />
              <span>
                <span className="block font-medium">Terakreditasi Unggul</span>
                <span className="block text-white/75">Akreditasi institusi 2025–2030</span>
              </span>
            </p>
          </Rise>

          <Line className="mt-12 bg-white/25" />
          <div className="grid gap-x-12 gap-y-10 py-12 lg:grid-cols-[1.1fr_2.4fr]">
            <div className="grid content-start gap-8 sm:grid-cols-2 lg:grid-cols-1">
              <Office title="Kampus Reuleut" address={campus.reuleut.address} href={campus.reuleut.mapsUrl} />
              <Office title="Kampus Bukit Indah" address={campus.address} href={campus.mapsUrl} />
              <Rise as="ul" className="space-y-1">
                {contact.map((c) => (
                  <li key={c.label} className="flex min-h-8 items-center gap-3">
                    <Icon name={c.icon} className="size-[18px] shrink-0 text-gold" />
                    {c.href ? (
                      <a href={c.href} className={link}>
                        {c.label}
                      </a>
                    ) : (
                      c.label
                    )}
                  </li>
                ))}
              </Rise>
            </div>
            <div className="grid grid-cols-2 gap-x-8 gap-y-10 lg:grid-cols-4">
              {columns.map((col) => (
                <Rise key={col.title}>
                  <h2 className="font-medium text-white">{col.title}</h2>
                  <ul className="mt-3">
                    {col.items.map(([label, href]) => (
                      <li key={label}>
                        <To href={href} className={`inline-block py-1.5 ${link}`}>
                          {label}
                        </To>
                      </li>
                    ))}
                  </ul>
                </Rise>
              ))}
            </div>
          </div>

          <Line className="bg-white/25" />
          <Rise className="flex flex-wrap items-center justify-between gap-x-10 gap-y-6 py-8">
            <ul className="flex gap-2">
              {campus.social.map((s) => (
                <li key={s.name}>
                  <a href={s.url} aria-label={`${s.name} Universitas Malikussaleh`} className="grid size-11 place-items-center rounded-full border border-white/30 text-white transition-colors hover:border-white hover:bg-white hover:text-black">
                    <Icon name={s.icon} className="size-[18px]" />
                  </a>
                </li>
              ))}
            </ul>
            <a href="#" className="inline-flex min-h-11 items-center gap-2 font-medium text-white underline-offset-4 hover:underline">
              Kembali ke atas
              <Icon name="up" />
            </a>
          </Rise>
        </Reveal>
      </Later>

      <div className="border-t border-white/15">
        <div className={`${wrap} grid gap-x-12 gap-y-6 py-8 text-xs lg:grid-cols-[1fr_1.6fr]`}>
          <div>
            <p className="text-white">© 2026 Universitas Malikussaleh</p>
            <ul className="mt-2 flex flex-wrap gap-x-5">
              {[
                ["Kebijakan privasi", `${u}/privacy-policy`],
                ["Ketentuan layanan", `${u}/term-of-services`],
                ["Peta situs", `${u}/sitemap`],
              ].map(([label, href]) => (
                <li key={label}>
                  <a href={href} className={`inline-block py-1.5 ${link}`}>
                    {label}
                  </a>
                </li>
              ))}
            </ul>
          </div>
          {/* Atribusi OpenStreetMap wajib tampil (lisensi ODbL). */}
          <p className="text-pretty">
            Foto dari <a href={campus.website} className="underline hover:text-white">unimal.ac.id</a> dan <a href={beritaUrl} className="underline hover:text-white">UnimalNews</a>. Bentuk gedung dari OpenStreetMap dan citra satelit,
            nama gedung dari label Google Maps, kontur tanah dari SRTM, rute dan jarak dari OSRM. Data peta © <a href="https://www.openstreetmap.org/copyright" className="underline hover:text-white">kontributor OpenStreetMap</a> (ODbL).
          </p>
        </div>
      </div>
    </footer>
  );
}
