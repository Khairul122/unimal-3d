"use client";

import { useEffect, useRef, useState } from "react";
import Icon from "@/components/Icon";
import Map2D from "@/components/Map2D";
import { sites } from "@/data/campus";
import { goToCampus, goToGate, locationById, openPanel, player, useTour } from "./store";

const hudButton =
  "pointer-events-auto inline-flex min-h-11 items-center gap-1.5 rounded-md border border-line bg-card/95 px-3 text-sm font-medium shadow-sm hover:border-ink";

const HELP_SEEN = "unimal-tour-help-seen";

const help = {
  mouse: [
    ["W A S D", "berjalan; tahan Shift untuk berlari"],
    ["Panah kiri/kanan", "menoleh"],
    ["Seret mouse", "melihat sekeliling"],
    ["Klik tanah", "berjalan ke titik itu"],
    ["Klik gedung", "membuka info gedung"],
  ],
  touch: [
    ["Geser layar", "melihat sekeliling"],
    ["Ketuk tanah", "berjalan ke titik itu"],
    ["Ketuk gedung", "membuka info gedung"],
  ],
};

const MINIMAP_SPAN = 240; // m, lebar area yang terlihat di minimap

function MiniMap({ highlight }: { highlight: string | null }) {
  const site = sites[useTour((s) => s.site)];
  const box = useRef<HTMLDivElement>(null);
  const marker = useRef<SVGGElement>(null);

  // Minimap mengikuti pemain: viewBox dan penanda digeser langsung tiap frame, tanpa state React.
  useEffect(() => {
    let raf = 0;
    const tick = () => {
      const h = MINIMAP_SPAN / 2;
      const view = `${player.x - h} ${player.z - h} ${MINIMAP_SPAN} ${MINIMAP_SPAN}`;
      box.current?.querySelectorAll("svg").forEach((svg) => svg.setAttribute("viewBox", view));
      marker.current?.setAttribute("transform", `translate(${player.x} ${player.z}) rotate(${(-player.yaw * 180) / Math.PI})`);
      raf = requestAnimationFrame(tick);
    };
    tick();
    return () => cancelAnimationFrame(raf);
  }, []);

  return (
    <div
      ref={box}
      className="pointer-events-auto relative size-28 overflow-hidden rounded-lg border border-line bg-card shadow-sm sm:size-40"
      onClickCapture={(e) => {
        const id = (e.target as Element).closest("[data-id]")?.getAttribute("data-id");
        if (!id) return;
        e.preventDefault(); // di halaman lain tautannya ke /peta; di tur buka panel saja
        openPanel(id);
      }}
    >
      <Map2D site={site} highlight={highlight} numbers={false} className="block size-full" />
      <svg className="pointer-events-none absolute inset-0 size-full" aria-hidden="true">
        <g ref={marker}>
          <path d="M0 -12 L8 8 L0 4 L-8 8 Z" strokeWidth={2} className="fill-accent stroke-card" />
        </g>
      </svg>
    </div>
  );
}

function HelpDialog({ dialog }: { dialog: React.RefObject<HTMLDialogElement | null> }) {
  const [touch] = useState(() => window.matchMedia("(pointer: coarse)").matches);

  useEffect(() => {
    if (!localStorage.getItem(HELP_SEEN)) dialog.current?.showModal();
  }, [dialog]);

  return (
    <dialog
      ref={dialog}
      aria-labelledby="bantuan-judul"
      onClose={() => localStorage.setItem(HELP_SEEN, "1")}
      className="m-auto w-[min(24rem,calc(100%-2rem))] rounded-2xl border border-line bg-card p-6 text-ink backdrop:bg-black/40"
    >
      <h2 id="bantuan-judul" className="font-display text-2xl">Cara berkeliling</h2>
      <dl className="mt-4 space-y-2 text-sm">
        {(touch ? help.touch : help.mouse).map(([key, what]) => (
          <div key={key} className="flex gap-3">
            <dt className="w-32 shrink-0 font-medium">{key}</dt>
            <dd className="text-muted">{what}</dd>
          </div>
        ))}
      </dl>
      <form method="dialog" className="mt-6">
        <button className="w-full rounded-md bg-accent px-4 py-2.5 font-medium text-accent-ink hover:brightness-110">Mengerti</button>
      </form>
    </dialog>
  );
}

export default function Hud() {
  const nearId = useTour((s) => s.nearId);
  const panelOpen = useTour((s) => s.panelId !== null);
  const status = useTour((s) => s.status);
  const near = locationById(nearId);
  const site = useTour((s) => s.site);
  const other = sites[site === "reuleut" ? "bukit-indah" : "reuleut"];
  const dialog = useRef<HTMLDialogElement>(null);

  return (
    <>
      <div className="pointer-events-none absolute left-3 top-3 flex flex-col items-start gap-2">
        <p className="inline-flex items-center gap-1.5 rounded-md bg-brand px-3 py-1.5 text-sm font-medium text-brand-ink shadow-sm">
          <Icon name="pin" />
          {near?.name ?? sites[site].name}
        </p>
        <MiniMap highlight={nearId} />
        <button type="button" onClick={() => goToCampus(other.id)} className={hudButton}>
          <Icon name="swap" />
          Ke {other.name}
        </button>
      </div>

      <div className="pointer-events-none absolute right-3 top-3 flex gap-2">
        <button type="button" onClick={() => dialog.current?.showModal()} aria-label="Cara berkeliling" className={`${hudButton} w-11 justify-center`}>
          ?
        </button>
      </div>

      <p
        role="status"
        className="pointer-events-none absolute bottom-20 left-3 max-w-[60%] rounded-md bg-ink/80 px-2.5 py-1 text-xs text-surface empty:bg-transparent empty:p-0 sm:bottom-4"
      >
        {status}
      </p>

      <div className={`pointer-events-none absolute inset-x-0 bottom-4 flex justify-center gap-2 px-3 ${panelOpen ? "max-sm:hidden" : ""}`}>
        <button type="button" onClick={goToGate} className={hudButton}>
          <Icon name="reset" />
          Ke titik awal
        </button>
        {near && (
          <button
            type="button"
            onClick={() => openPanel(near.id)}
            className="pointer-events-auto inline-flex min-h-11 max-w-60 items-center rounded-md bg-accent px-3 text-sm font-medium text-accent-ink shadow-sm hover:brightness-110"
          >
            <span className="truncate">Lihat {near.name}</span>
          </button>
        )}
      </div>

      <a
        href="https://www.openstreetmap.org/copyright"
        className="absolute right-1 bottom-0.5 rounded bg-card/70 px-1 text-[10px] text-muted hover:text-ink"
      >
        Peta © OpenStreetMap
      </a>

      <HelpDialog dialog={dialog} />
    </>
  );
}
