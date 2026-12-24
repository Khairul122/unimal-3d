"use client";

import dynamic from "next/dynamic";
import { useEffect, useRef, useState, useSyncExternalStore, type KeyboardEvent, type MouseEvent, type ReactNode } from "react";
import Icon from "../Icon";
import { hasWebGL2 } from "@/lib/webgl";
import type { Box } from "@/data/campus";
import type { CampusId } from "@/data/kampus";
import type { Pt } from "@/data/osm";
import type { Engine } from "./engine";
import type { Place } from "./shared";

// Denah 2D langsung bisa dipakai; three.js baru diunduh saat peta dimiringkan atau tampilan udara dipilih.
const loadScene = () => import("./MapScene");
const MapScene = dynamic(loadScene, {
  ssr: false,
  loading: () => (
    <p role="status" className="absolute top-20 left-3 z-10 rounded-lg bg-card px-3 py-2 text-sm shadow-sm">
      Memuat gedung 3D
    </p>
  ),
});

/** Penanda yang posisinya diatur Engine. `height` = tinggi di atas tanah saat 3D, `radius` = lingkaran akurasi (m). */
export function Mark({ at, height = 0, radius, top, children }: { at: Pt; height?: number; radius?: number; top?: boolean; children: ReactNode }) {
  return (
    <div data-x={at[0]} data-z={at[1]} data-y={height} data-r={radius} data-top={top ? "" : undefined} className="invisible absolute top-0 left-0 size-0">
      {children}
    </div>
  );
}

const halo = "[text-shadow:0_0_2px_var(--color-card),0_0_2px_var(--color-card),0_0_3px_var(--color-card),0_0_4px_var(--color-card)]";
const card = "rounded-lg border border-line bg-card shadow-sm";
const square = "grid size-11 place-items-center text-ink transition-colors hover:bg-surface";

const watchFullscreen = (cb: () => void) => {
  document.addEventListener("fullscreenchange", cb);
  return () => document.removeEventListener("fullscreenchange", cb);
};

type Menu = { sx: number; sy: number; p: Pt };
export type MenuItem = { label: string; run: (p: Pt) => void };

function ContextMenu({ at, floor, items, coords, onClose }: { at: Menu; floor: number; items: MenuItem[]; coords: string; onClose: () => void }) {
  const box = useRef<HTMLDivElement>(null);
  // Muncul di dekat kursor, digeser seperlunya supaya tidak keluar dari bingkai peta.
  useEffect(() => {
    const el = box.current!;
    const { clientWidth: w } = el.offsetParent!;
    el.style.left = `${Math.max(8, Math.min(at.sx, w - el.offsetWidth - 8))}px`;
    el.style.top = `${Math.max(8, Math.min(at.sy, floor - el.offsetHeight - 8))}px`;
    el.querySelector("button")!.focus();
  }, [at, floor]);
  const key = (e: KeyboardEvent) => {
    if (e.key === "Escape" || e.key === "Tab") return onClose();
    const move = { ArrowDown: 1, ArrowUp: -1 }[e.key];
    if (!move) return;
    e.preventDefault();
    const all = [...box.current!.querySelectorAll("button")];
    all[(all.indexOf(document.activeElement as HTMLButtonElement) + move + all.length) % all.length].focus();
  };
  return (
    <div ref={box} role="menu" aria-label="Titik di peta" onKeyDown={key} className="absolute z-20 w-60 rounded-xl border border-line bg-card p-1 shadow-lg">
      {[{ label: coords, run: items[0].run }, ...items.slice(1)].map((item) => (
        <button
          key={item.label}
          type="button"
          role="menuitem"
          onClick={() => {
            item.run(at.p);
            onClose();
          }}
          className="flex min-h-11 w-full items-center rounded-lg px-3 text-left text-sm tabular-nums transition-colors hover:bg-surface focus-visible:bg-surface"
        >
          {item.label}
        </button>
      ))}
    </div>
  );
}

/** Bingkai peta: denah, scene 3D, pin, garis, dan semua tombol di atas peta. */
export default function Stage({
  engine,
  campus,
  bounds,
  places,
  visible,
  selected,
  lines,
  marks,
  tool,
  menu: items,
  coords,
  locating,
  onPick,
  onTool,
  onLocate,
  onPegman,
  onFullscreen,
  onNotice,
  children,
}: {
  engine: Engine;
  campus: CampusId;
  bounds: Box;
  places: Place[];
  visible: (p: Place) => boolean;
  selected: string[]; // tempat yang dibuka, atau kedua ujung rute
  lines: ReactNode; // <path data-pts>
  marks: ReactNode; // <Mark>
  tool: boolean; // sedang memilih titik: klik di mana pun memberi titik, bukan membuka gedung
  menu: MenuItem[]; // butir pertama = salin koordinat
  coords: (p: Pt) => string;
  locating: boolean;
  onPick: (id: string) => void;
  onTool: (p: Pt) => void;
  onLocate: () => void;
  onPegman: () => void;
  onFullscreen: () => void;
  onNotice: (text: string) => void;
  children: ReactNode; // denah SVG dari server
}) {
  const stage = useRef<HTMLDivElement>(null);
  const sheet = useRef<HTMLDivElement>(null);
  const pins = useRef<HTMLDivElement>(null);
  const svg = useRef<SVGSVGElement>(null);
  const cover = useRef<HTMLDivElement>(null);
  const compass = useRef<HTMLButtonElement>(null);
  const scale = useRef<HTMLSpanElement>(null);

  const [tilted, setTilted] = useState(false);
  const [scene, setScene] = useState<"off" | "on" | "none">("off");
  const [menu, setMenu] = useState<(Menu & { floor: number }) | null>(null);
  const [aerial, setAerial] = useState(false);
  const [names, setNames] = useState(true);
  const [contourOn, setContourOn] = useState(false);
  const [contours, setContours] = useState<{ box: Box; d: string } | null>(null); // path SVG kampus yang terakhir dihitung
  const full = useSyncExternalStore(watchFullscreen, () => (document.fullscreenEnabled ? (document.fullscreenElement ? "on" : "off") : ""), () => "");

  const wantScene = () => setScene((s) => (s === "off" ? (hasWebGL2() ? "on" : "none") : s));

  useEffect(() => {
    sheet.current!.querySelectorAll("a").forEach((a) => (a.tabIndex = -1)); // daftar di sampingnya sudah memuat tautan yang sama
    return engine.attach(
      { stage: stage.current!, sheet: sheet.current!, pins: pins.current!, lines: svg.current!, cover: cover.current!, compass: compass.current!, scale: scale.current! },
      {
        onMenu: (at) => setMenu(at && { ...at, floor: cover.current!.offsetTop }), // di HP bagian bawah peta tertutup lembar daftar
        onTilt: (on) => {
          setTilted(on);
          if (on) wantScene();
        },
      },
    );
  }, [engine]);
  useEffect(() => engine.sync()); // tiap render: pin dan garis bisa berubah
  useEffect(() => {
    if (scene === "none") onNotice("Browser ini belum bisa menampilkan gedung 3D");
  }, [scene, onNotice]);

  const staleContours = contourOn && contours?.box !== bounds;
  useEffect(() => {
    if (staleContours) import("@/lib/contours").then(({ contourPath }) => setContours({ box: bounds, d: contourPath(bounds) }));
  }, [staleContours, bounds]);

  // Dijalankan sebelum klik sampai ke tautan denah, pin, atau scene 3D.
  const click = (e: MouseEvent) => {
    if (e.detail === 0) return;
    const id = (e.target as Element).closest("[data-id]")?.getAttribute("data-id");
    if (!engine.moved() && !tool && !id) return; // mungkin gedung di scene 3D
    e.preventDefault();
    e.stopPropagation();
    if (engine.moved()) return;
    const p = tool ? engine.pointAt(e) : null;
    if (p) onTool(p);
    else if (id && !tool) onPick(id);
  };


  return (
    <>
      <div
        ref={stage}
        role="region"
        aria-label="Peta kampus"
        aria-describedby="peta-bantuan"
        tabIndex={0}
        onClickCapture={click}
        className={`absolute inset-0 isolate touch-none overflow-clip select-none focus-visible:-outline-offset-2 ${
          tool ? "cursor-crosshair" : "cursor-grab active:cursor-grabbing in-[[style*=pointer]]:cursor-pointer"
        }`}
      >
        <div ref={sheet} className="map-sheet absolute inset-x-0 top-0 bottom-(--cover)">
          {children}
          {contourOn && contours?.box === bounds && (
            <svg aria-hidden="true" viewBox={`${bounds.minX} ${bounds.minZ} ${bounds.maxX - bounds.minX} ${bounds.maxZ - bounds.minZ}`} className="pointer-events-none absolute inset-0 size-full">
              <path d={contours.d} fill="none" strokeWidth={0.8} className="stroke-map-stroke/70" />
            </svg>
          )}
        </div>
        {scene === "on" && <MapScene engine={engine} campus={campus} stage={stage} onPick={onPick} />}
        <svg ref={svg} aria-hidden="true" fill="none" strokeLinecap="round" strokeLinejoin="round" className="pointer-events-none absolute inset-0 size-full">
          {lines}
        </svg>
        <div ref={pins} className="pointer-events-none absolute inset-0 isolate">
          {places.map((p) => (
            <div
              key={p.id}
              data-x={p.at[0]}
              data-z={p.at[1]}
              data-y={p.height}
              data-top={selected.includes(p.id) ? "" : undefined}
              hidden={!visible(p)}
              className="group invisible absolute top-0 left-0 size-0 hover:z-[100000]!"
            >
              <span className="absolute bottom-0 h-2.5 w-px bg-ink/60 opacity-(--k,0)" />
              <button
                type="button"
                tabIndex={-1}
                data-id={p.id}
                aria-label={p.name}
                className={`absolute top-[calc(var(--k,0)*-26px)] left-0 -translate-1/2 cursor-pointer rounded-full border-2 shadow-sm transition-[scale,border-color] duration-150 ${tool ? "" : "pointer-events-auto"} ${
                  selected.includes(p.id) ? "scale-125 border-accent" : "border-card hover:scale-110"
                }`}
              >
                {p.badge}
              </button>
              {(names || selected.includes(p.id)) && (
                <span
                  data-label=""
                  className={`absolute top-[calc(var(--k,0)*-26px)] w-max max-w-36 -translate-y-1/2 text-xs leading-tight font-medium text-ink transition-opacity duration-150 group-data-crowded:opacity-0 group-hover:opacity-100 ${selected.includes(p.id) ? "left-6" : "left-[18px]"} ${halo}`}
                >
                  {p.name}
                </span>
              )}
            </div>
          ))}
          {marks}
        </div>
      </div>
      <p id="peta-bantuan" className="sr-only">
        Panah menggeser, tambah dan kurang memperbesar, Shift dan panah memutar atau memiringkan, Home menampilkan seluruh kampus. Semua lokasi juga ada di daftar.
      </p>
      <div ref={cover} className="pointer-events-none absolute inset-x-0 bottom-0 h-(--cover)" />

      {menu && (
        <ContextMenu
          at={menu}
          floor={menu.floor}
          items={items}
          coords={coords(menu.p)}
          onClose={() => {
            setMenu(null);
            stage.current?.focus({ preventScroll: true });
          }}
        />
      )}

      <div role="group" aria-label="Tampilan peta" className={`absolute top-3 left-3 flex gap-1 p-1 noscript:hidden ${card}`}>
        {[false, true].map((on) => (
          <button
            key={String(on)}
            type="button"
            aria-pressed={tilted === on}
            onPointerEnter={() => on && void loadScene()}
            onClick={() => engine.tilt(on)}
            className="h-11 rounded-md px-4 text-sm font-medium text-ink transition-colors hover:bg-surface aria-pressed:bg-accent aria-pressed:text-accent-ink"
          >
            {on ? "3D" : "2D"}
          </button>
        ))}
      </div>

      <div className="absolute top-3 right-3 flex flex-col items-end gap-2 noscript:hidden">
        {full && (
          <button type="button" onClick={onFullscreen} aria-pressed={full === "on"} aria-label="Layar penuh" className={`${card} ${square}`}>
            <Icon name={full === "on" ? "close" : "expand"} className="size-5" />
          </button>
        )}
        <details className="group/layers relative">
          <summary aria-label="Lapisan peta" className={`${card} ${square} cursor-pointer list-none [&::-webkit-details-marker]:hidden`}>
            <Icon name="layers" className="size-5" />
          </summary>
          <div className={`absolute top-0 right-13 z-10 w-60 p-3 text-sm ${card}`}>
            <fieldset>
              <legend className="text-muted">Jenis peta</legend>
              {[false, true].map((on) => (
                <label key={String(on)} className="flex min-h-11 items-center gap-3">
                  <input
                    type="radio"
                    name="jenis-peta"
                    checked={aerial === on}
                    onChange={() => {
                      setAerial(on);
                      engine.setAerial(on);
                      if (on) wantScene();
                    }}
                    className="size-4 accent-accent"
                  />
                  {on ? "Udara (model 3D)" : "Denah"}
                </label>
              ))}
            </fieldset>
            <fieldset className="mt-1 border-t border-line pt-3">
              <legend className="sr-only">Detail peta</legend>
              <label className="flex min-h-11 items-center gap-3">
                <input type="checkbox" checked={names} onChange={(e) => setNames(e.target.checked)} className="size-4 accent-accent" />
                Nama lokasi
              </label>
              <label className="flex min-h-11 items-center gap-3">
                <input type="checkbox" checked={contourOn} onChange={(e) => setContourOn(e.target.checked)} className="size-4 accent-accent" />
                Garis kontur tiap 5 m
              </label>
            </fieldset>
          </div>
        </details>
      </div>

      <div className="absolute right-3 bottom-[calc(var(--cover)+0.75rem)] flex flex-col gap-2 noscript:hidden">
        <button
          ref={compass}
          type="button"
          data-north=""
          onClick={() => engine.north()}
          aria-label="Putar peta ke utara"
          className={`${card} ${square} transition-opacity data-north:pointer-events-none data-north:opacity-0`}
        >
          <svg viewBox="0 0 24 24" aria-hidden="true" className="size-6 rotate-(--turn)">
            <path d="M12 2l4 10H8Z" className="fill-accent" />
            <path d="M12 22l4-10H8Z" className="fill-line" />
          </svg>
        </button>
        <button type="button" onClick={onPegman} aria-label="Masuk tur 3D dari satu titik di peta" title="Masuk tur 3D dari satu titik" className={`${card} ${square}`}>
          <Icon name="person" className="size-5" />
        </button>
        <button type="button" onClick={onLocate} aria-label="Lokasi saya" title="Lokasi saya" className={`${card} ${square}`}>
          <Icon name="locate" className={`size-5 ${locating ? "text-accent" : ""}`} />
        </button>
        <div role="group" aria-label="Perbesaran peta" className={`divide-y divide-line overflow-hidden ${card}`}>
          <button type="button" onClick={() => engine.zoom(0.6)} aria-label="Perbesar peta" className={square}>
            <Icon name="plus" className="size-5" />
          </button>
          <button type="button" onClick={() => engine.zoom(1 / 0.6)} aria-label="Perkecil peta" className={square}>
            <Icon name="minus" className="size-5" />
          </button>
        </div>
      </div>

      <div className="pointer-events-none absolute bottom-[calc(var(--cover)+0.75rem)] left-3 text-xs text-ink">
        <span ref={scale} className={`block border-x border-b border-ink px-1 text-center tabular-nums noscript:hidden ${halo}`} />
        <a href="https://www.openstreetmap.org/copyright" className={`pointer-events-auto mt-1 inline-block underline-offset-2 hover:underline ${halo}`}>
          © OpenStreetMap
        </a>
      </div>
    </>
  );
}
