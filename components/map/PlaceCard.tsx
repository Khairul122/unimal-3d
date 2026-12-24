"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import Icon from "../Icon";
import { googlePlace, latLngText, meters } from "@/lib/geo";
import type { Pt } from "@/data/osm";
import { button, primary, span, type Place } from "./shared";

/** Jam, akses, dan prodi. Dipakai kartu tempat, dan di daftar untuk halaman tanpa JavaScript. */
export function PlaceFacts({ place: p }: { place: Place }) {
  return (
    <>
      <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 text-sm">
        {[["Jam layanan", p.hours], ["Akses", p.access], ["Jalan", p.street]].map(
          ([k, v]) =>
            v && (
              <div key={k} className="contents">
                <dt className="text-muted">{k}</dt>
                <dd>{v}</dd>
              </div>
            ),
        )}
      </dl>
      {p.prodi.length > 0 && (
        <div className="mt-4 text-sm">
          <h3 className="text-muted">Program terkait</h3>
          <ul className="mt-1 flex flex-wrap gap-x-4">
            {p.prodi.map((x) => (
              <li key={x.id}>
                <Link href={`/prodi#${x.id}`} className="inline-block py-1 text-accent underline-offset-4 hover:underline">
                  {x.name}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      )}
    </>
  );
}

/** Kartu titik atau tempat: tombol aksi sama untuk keduanya. */
export function PointActions({ at, tour, onRoute, onShare, children }: { at: Pt; tour: string; onRoute: () => void; onShare: () => void; children?: ReactNode }) {
  return (
    <div className="mt-4 grid grid-cols-2 gap-2">
      <button type="button" onClick={onRoute} className={`${primary} col-span-2`}>
        <Icon name="route" />
        Rute
      </button>
      <Link href={tour} className={button}>
        <Icon name="person" />
        Tur 3D
      </Link>
      {children}
      <button type="button" onClick={onShare} className={button}>
        <Icon name="share" />
        Bagikan
      </button>
      <a href={googlePlace(at)} target="_blank" rel="noreferrer" className={`${button} even:col-span-2`}>
        <Icon name="external" />
        Google Maps
      </a>
    </div>
  );
}

export function Coordinates({ at, onCopy }: { at: Pt; onCopy: (text: string) => void }) {
  const text = latLngText(at);
  return (
    <button type="button" onClick={() => onCopy(text)} className="mt-2 inline-flex min-h-11 items-center gap-2 text-sm text-muted tabular-nums transition-colors hover:text-ink">
      <Icon name="copy" />
      <span className="sr-only">Salin koordinat </span>
      {text.replace(",", ", ")}
    </button>
  );
}

export default function PlaceCard({
  place: p,
  places,
  saved,
  onSave,
  onRoute,
  onShare,
  onCopy,
  onSelect,
}: {
  place: Place;
  places: Place[];
  saved: boolean;
  onSave: () => void;
  onRoute: () => void;
  onShare: () => void;
  onCopy: (text: string) => void;
  onSelect: (id: string) => void;
}) {
  const near = places
    .filter((o) => o.id !== p.id)
    .map((o) => ({ o, d: span(o.at, p.at) }))
    .sort((a, b) => a.d - b.d)
    .slice(0, 3);
  return (
    <article aria-labelledby="tempat-judul">
      {p.image && (
        // eslint-disable-next-line @next/next/no-img-element -- ekspor statis tanpa pengolah gambar; ukurannya sudah pas
        <img src={p.image} width={1536} height={639} alt={`${p.name} di model 3D kampus`} className="aspect-12/5 w-full bg-sky object-cover" />
      )}
      <div className="p-4">
        <div className="flex items-start gap-3">
          <span className="mt-0.5">{p.badge}</span>
          <div className="min-w-0">
            <h2 id="tempat-judul" tabIndex={-1} data-focus="" className="font-display text-xl leading-snug outline-none">
              {p.name}
            </h2>
            <p className="text-sm text-muted">
              {p.label} · {p.campusName}
            </p>
          </div>
        </div>
        <PointActions at={p.at} tour={`/tour/?lokasi=${p.id}`} onRoute={onRoute} onShare={onShare}>
          <button type="button" onClick={onSave} aria-pressed={saved} className={`${button} aria-pressed:border-accent aria-pressed:text-accent`}>
            <Icon name="save" className={saved ? "size-4 fill-current" : "size-4"} />
            {saved ? "Tersimpan" : "Simpan"}
          </button>
        </PointActions>
        <p className="mt-4 mb-4 text-sm">{p.description}</p>
        <PlaceFacts place={p} />
        <Coordinates at={p.at} onCopy={onCopy} />

        <h3 className="mt-4 text-sm text-muted">Di sekitarnya</h3>
        <ul className="-mx-2 mt-1">
          {near.map(({ o, d }) => (
            <li key={o.id}>
              <button type="button" onClick={() => onSelect(o.id)} className="flex min-h-11 w-full items-center gap-3 rounded-lg px-2 py-1 text-left text-sm transition-colors hover:bg-surface">
                {o.badge}
                <span className="min-w-0 flex-1 truncate font-medium">{o.name}</span>
                <span className="text-muted tabular-nums">{meters(d)}</span>
              </button>
            </li>
          ))}
        </ul>
      </div>
    </article>
  );
}
