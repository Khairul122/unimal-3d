import type { Metadata } from "next";
import Archive from "@/components/berita/Archive";
import Spotlight from "@/components/berita/Spotlight";
import Action from "@/components/home/Action";
import { Hover, HoverLine, Later, Line, Reveal, Rise, Words } from "@/components/home/Motion";
import { Progress } from "@/components/home/Scroll";
import { h1, h2, stretch, tanggal, wrap } from "@/components/section";
import { berita, beritaUrl, foto, pengumuman, rubrik } from "@/data/berita";

export const metadata: Metadata = {
  title: "Berita",
  description: "Berita, prestasi, dan pengumuman resmi Universitas Malikussaleh, dirangkum dari UnimalNews.",
};

export default function BeritaPage() {
  return (
    <>
      <Progress />
      <section data-dark="" className="-mt-[65px] overflow-hidden bg-brand pt-32 pb-16 text-white lg:pt-44 lg:pb-28">
        <Reveal className={`${wrap} flex flex-wrap items-end justify-between gap-x-16 gap-y-6`}>
          <h1 className={h1}>
            <Words>Berita dan kegiatan kampus</Words>
          </h1>
          <Rise className="max-w-sm text-pretty text-white/80">Dirangkum dari UnimalNews, portal berita resmi universitas</Rise>
        </Reveal>
        <div className={`${wrap} mt-10 lg:mt-16`}>
          <Spotlight
            slides={berita
              .filter((b) => b.sorotan)
              .map((b) => ({ slug: b.slug, judul: b.judul, ringkasan: b.ringkasan, tanggal: tanggal(b.tanggal), rubrik: b.rubrik, foto: foto(b), kecil: foto(b, true), alt: b.alt }))}
          />
        </div>
      </section>

      <Later>
        <section aria-labelledby="semua-judul" className="py-20 lg:py-32">
          <Reveal className={wrap}>
            <h2 id="semua-judul" className={h2}>
              <Words>Semua berita</Words>
            </h2>
          </Reveal>
          <div className={`${wrap} mt-10 grid grid-cols-[minmax(0,1fr)] gap-x-16 gap-y-20 lg:mt-14 lg:grid-cols-[minmax(0,1fr)_19rem]`}>
            <Archive
              rubrik={[...rubrik]}
              cards={berita.map((b) => ({ slug: b.slug, judul: b.judul, ringkasan: b.ringkasan, iso: b.tanggal, tanggal: tanggal(b.tanggal), rubrik: b.rubrik, foto: foto(b), kecil: foto(b, true), alt: b.alt }))}
            />
            <aside aria-labelledby="pengumuman-judul" className="self-start lg:sticky lg:top-24">
              <Reveal>
                <Rise>
                  <h2 id="pengumuman-judul" className="font-display text-2xl tracking-[-0.02em]">
                    Pengumuman resmi
                  </h2>
                </Rise>
                <Line className="mt-5 bg-ink/25" />
                <ul>
                  {pengumuman.map((p) => (
                    <Rise as="li" key={p.url}>
                      <Hover className="relative border-b border-line py-5">
                        <HoverLine className="-bottom-px left-0 h-0.5 w-full" />
                        <time dateTime={p.tanggal} className="text-sm text-muted">
                          {tanggal(p.tanggal)}
                        </time>
                        <p className="mt-1 leading-snug font-medium text-pretty">
                          <a href={p.url} className={stretch}>
                            {p.judul}
                          </a>
                        </p>
                      </Hover>
                    </Rise>
                  ))}
                </ul>
                <Rise className="mt-8">
                  <Action href={beritaUrl} tone="line" className="w-full">
                    Arsip UnimalNews
                  </Action>
                </Rise>
              </Reveal>
            </aside>
          </div>
        </section>
      </Later>
    </>
  );
}
