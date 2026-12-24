import type { Metadata } from "next";
import Link from "next/link";
import Share from "@/components/berita/Share";
import Action from "@/components/home/Action";
import { Hover, HoverArrow, Later, Line, Reveal, Rise, Unveil, Words } from "@/components/home/Motion";
import { Progress } from "@/components/home/Scroll";
import Icon from "@/components/Icon";
import { stretch, tanggal, wrap } from "@/components/section";
import { berita, foto } from "@/data/berita";

export const dynamicParams = false;
export const generateStaticParams = () => berita.map(({ slug }) => ({ slug }));

const find = (slug: string) => berita.find((b) => b.slug === slug)!;

export async function generateMetadata({ params }: PageProps<"/berita/[slug]">): Promise<Metadata> {
  const b = find((await params).slug);
  return { title: b.judul, description: b.ringkasan };
}

export default async function BeritaDetail({ params }: PageProps<"/berita/[slug]">) {
  const b = find((await params).slug);
  const i = berita.indexOf(b);
  // Daftar diurutkan dari yang terbaru: indeks lebih kecil berarti lebih baru.
  const near = [
    { arah: "Lebih baru", item: berita[i - 1] },
    { arah: "Sebelumnya", item: berita[i + 1] },
  ];
  return (
    <>
      <Progress />
      <article>
        <header data-dark="" className="-mt-[65px] bg-brand pt-28 pb-40 text-white lg:pt-40 lg:pb-72">
          <Reveal className={wrap}>
            <Rise>
              <Link href="/berita" className="inline-flex min-h-11 items-center gap-2 text-sm text-white/80 underline-offset-4 hover:text-white hover:underline">
                <Icon name="left" />
                Semua berita
              </Link>
            </Rise>
            <h1 className="mt-6 max-w-4xl font-display text-[clamp(2rem,1.2rem+3vw,3.75rem)] leading-[1.1] tracking-[-0.03em]">
              <Words>{b.judul}</Words>
            </h1>
            <Rise className="mt-6 text-white/80">
              {b.rubrik}, <time dateTime={b.tanggal}>{tanggal(b.tanggal)}</time>
            </Rise>
          </Reveal>
        </header>
        <div className={wrap}>
          <Reveal className="-mt-32 lg:-mt-60">
            <Unveil className="rounded-xl">
              <picture><img src={foto(b)} srcSet={`${foto(b, true)} 600w, ${foto(b)} 1200w`} sizes="(width < 72rem) 100vw, 1120px" alt={b.alt} width={1200} height={800} fetchPriority="high" className="aspect-3/2 w-full object-cover lg:aspect-2/1 lg:object-[50%_35%]" /></picture>
            </Unveil>
          </Reveal>
          <div className="grid gap-x-20 gap-y-12 py-14 lg:grid-cols-[minmax(0,1fr)_20rem] lg:py-24">
            <Reveal className="max-w-2xl">
              <Rise>
                <p className="text-xl leading-relaxed font-medium text-pretty lg:text-2xl lg:leading-relaxed">{b.ringkasan}</p>
              </Rise>
              {b.isi.map((p) => (
                <Rise key={p} className="mt-6 text-lg leading-relaxed text-pretty text-ink/85">
                  {p}
                </Rise>
              ))}
              <Rise className="mt-10 flex flex-wrap gap-3">
                <Action href={b.url} tone="navy" icon="external" className="max-sm:grow">
                  Baca naskah asli
                </Action>
                <Share title={b.judul} />
              </Rise>
              <Rise className="mt-6 text-sm text-muted">Ringkasan ini ditulis ulang dari UnimalNews</Rise>
            </Reveal>
            <aside aria-labelledby="fakta-judul" className="self-start lg:sticky lg:top-24">
              <Reveal>
                <Rise>
                  <h2 id="fakta-judul" className="text-lg font-medium">
                    Fakta singkat
                  </h2>
                </Rise>
                <Line className="mt-4 bg-gold" />
                <dl>
                  {b.fakta.map(([label, nilai]) => (
                    <Rise key={label} className="border-b border-line py-4">
                      <dt className="text-sm text-muted">{label}</dt>
                      <dd className="mt-1 font-medium text-pretty break-words">{nilai}</dd>
                    </Rise>
                  ))}
                </dl>
              </Reveal>
            </aside>
          </div>
        </div>
      </article>

      <Later>
        <nav aria-label="Berita lain" className="border-t border-line bg-card">
          <Reveal className={`${wrap} grid sm:grid-cols-2`}>
            {near.map(
              ({ arah, item }, k) =>
                item && (
                  <Rise key={arah} className={`group ${k ? "sm:col-start-2 sm:border-l sm:border-line sm:pl-10" : "sm:pr-10"} ${k && near[0].item ? "max-sm:border-t max-sm:border-line" : ""}`}>
                    <Hover className="relative flex h-full items-center gap-6 py-8 lg:py-12">
                      <picture className="shrink-0"><img src={foto(item, true)} alt="" width={600} height={400} loading="lazy" className="aspect-square w-24 shrink-0 rounded-lg object-cover lg:w-32" /></picture>
                      <div>
                        <p className="flex items-center gap-2 text-sm text-muted">
                          {arah}
                          <span className="text-accent">
                            <HoverArrow>
                              <Icon name="arrow" />
                            </HoverArrow>
                          </span>
                        </p>
                        <p className="mt-2 leading-snug font-medium text-balance lg:text-lg">
                          <Link href={`/berita/${item.slug}`} className={stretch}>
                            {item.judul}
                          </Link>
                        </p>
                      </div>
                    </Hover>
                  </Rise>
                ),
            )}
          </Reveal>
        </nav>
      </Later>
    </>
  );
}
