"use client";

import { useEffect, useRef } from "react";
import Link from "next/link";
import Icon from "@/components/Icon";
import { categoryLabel, prodi, tourHref } from "@/data/campus";
import { closePanel, jumpTo, locationById, useTour } from "./store";

const prodiName = Object.fromEntries(prodi.map((p) => [p.id, p.name]));
const action = "inline-flex min-h-11 items-center rounded-md border border-line px-3 text-sm font-medium hover:border-ink";

export default function InfoPanel() {
  const location = locationById(useTour((s) => s.panelId));
  const heading = useRef<HTMLHeadingElement>(null);

  // Fokus ke judul saat panel dibuka, Esc menutup, fokus kembali ke pembuka saat ditutup.
  useEffect(() => {
    if (!location) return;
    const opener = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    heading.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && closePanel();
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      opener?.focus();
    };
  }, [location]);

  if (!location) return null;
  const l = location;

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(new URL(tourHref(l.id), window.location.origin).href);
      useTour.setState({ status: "Tautan disalin." });
    } catch {
      useTour.setState({ status: "Tautan tidak bisa disalin di browser ini." });
    }
  };

  return (
    <aside
      aria-labelledby="panel-judul"
      className="absolute inset-x-0 bottom-0 max-h-[65%] overflow-y-auto rounded-t-2xl border border-line bg-card p-5 shadow-xl sm:inset-x-auto sm:top-16 sm:right-3 sm:bottom-auto sm:max-h-[calc(100%-5rem)] sm:w-96 sm:rounded-2xl"
    >
      <div className="flex items-start justify-between gap-3">
        <p className="pt-1 text-xs font-medium tracking-wide text-muted">{categoryLabel[l.category]}</p>
        <button type="button" onClick={closePanel} aria-label="Tutup panel" className="-m-2 grid size-11 place-items-center rounded-md hover:bg-surface">
          <Icon name="close" className="size-5" />
        </button>
      </div>
      <h2 id="panel-judul" ref={heading} tabIndex={-1} className="font-display text-2xl leading-tight outline-none">
        {l.name}
      </h2>
      <p className="mt-2 text-muted">{l.description}</p>

      {(l.hours || l.access) && (
        <dl className="mt-4 space-y-3 text-sm">
          {l.hours && (
            <div>
              <dt className="text-muted">Jam layanan</dt>
              <dd>{l.hours}</dd>
            </div>
          )}
          {l.access && (
            <div>
              <dt className="text-muted">Akses lokasi</dt>
              <dd>{l.access}</dd>
            </div>
          )}
        </dl>
      )}

      {l.prodi && l.prodi.length > 0 && (
        <>
          <h3 className="mt-5 font-display text-lg">Program terkait</h3>
          <ul className="mt-1 list-disc space-y-0.5 pl-5 text-sm">
            {l.prodi.map((id) => (
              <li key={id}>
                <Link href={`/prodi#${id}`} className="text-accent underline">
                  {prodiName[id]}
                </Link>
              </li>
            ))}
          </ul>
        </>
      )}

      <div className="mt-6 flex flex-wrap gap-2">
        <button type="button" onClick={() => jumpTo(l.view, `Menuju ${l.name}.`)} className={action}>
          Tuju lokasi ini
        </button>
        <Link href={`/peta#${l.id}`} className={action}>
          Lihat di peta
        </Link>
        <button type="button" onClick={copyLink} className={action}>
          Salin tautan
        </button>
      </div>
    </aside>
  );
}
