"use client";

import Icon from "../Icon";
import { googleRoute, meters, minutes } from "@/lib/geo";
import type { Route } from "@/lib/route";
import type { CampusId } from "@/data/kampus";
import type { Spot } from "@/lib/map-url";
import type { Pt } from "@/data/osm";
import Search from "./Search";
import { button, type Place, type Street } from "./shared";

export type Mode = "jalan" | "kendaraan";

/** Panel rute: asal, tujuan, cara, waktu, dan petunjuk belok. */
export default function Directions({
  from,
  to,
  names,
  campus,
  places,
  streets,
  recent,
  mode,
  onMode,
  onChange,
  route,
  note,
  end,
  onStep,
  onShare,
}: {
  from?: Spot;
  to?: Spot;
  names: { from: string; to: string };
  campus: CampusId;
  places: Place[];
  streets: Street[];
  recent: string[];
  mode: Mode;
  onMode: (m: Mode) => void;
  onChange: (from?: Spot, to?: Spot) => void;
  route: Route | null;
  note: string; // alasan rute belum ada
  end: Pt | null;
  onStep: (at: Pt) => void;
  onShare: () => void;
}) {
  const field = { campus, places, streets, recent, me: true };
  return (
    <div className="p-4">
      <div className="flex items-center gap-2">
        <div className="min-w-0 flex-1 space-y-2">
          <Search key="dari" {...field} label="Titik awal" placeholder="Pilih titik awal" value={names.from} autoFocus={!from && Boolean(to)} onPick={(s) => onChange(s, to)} />
          <Search key="ke" {...field} label="Tujuan" placeholder="Pilih tujuan" value={names.to} autoFocus={!to && Boolean(from)} onPick={(s) => onChange(from, s)} />
        </div>
        <button type="button" onClick={() => onChange(to, from)} aria-label="Tukar titik awal dan tujuan" className="grid size-11 shrink-0 place-items-center rounded-lg transition-colors hover:bg-surface">
          <Icon name="swap" className="size-5" />
        </button>
      </div>

      <div role="group" aria-label="Cara bepergian" className="mt-3 grid grid-cols-2 gap-1 rounded-lg border border-line p-1">
        {(["jalan", "kendaraan"] as const).map((m) => (
          <button
            key={m}
            type="button"
            aria-pressed={mode === m}
            onClick={() => onMode(m)}
            className="inline-flex h-11 items-center justify-center gap-2 rounded-md text-sm font-medium transition-colors hover:bg-surface aria-pressed:bg-accent aria-pressed:text-accent-ink"
          >
            <Icon name={m === "jalan" ? "walk" : "car"} />
            {m === "jalan" ? "Jalan kaki" : "Kendaraan"}
          </button>
        ))}
      </div>

      <div aria-live="polite">
        {!route && <p className="mt-4 text-sm text-muted">{note}</p>}
        {route && (
          <p className="mt-4 font-display text-2xl tabular-nums">
            {minutes(route.m, mode)} menit <span className="text-base font-normal text-muted">({meters(route.m)})</span>
          </p>
        )}
      </div>
      {route && (
        <>
          <p className="text-sm text-muted">Perkiraan lewat jalan kampus, tanpa lalu lintas</p>
          <div className="mt-3 grid grid-cols-2 gap-2">
            <button type="button" onClick={onShare} className={button}>
              <Icon name="share" />
              Bagikan
            </button>
            {end && (
              <a href={googleRoute(end)} target="_blank" rel="noreferrer" className={button}>
                <Icon name="external" />
                Google Maps
              </a>
            )}
          </div>
          <ol className="-mx-2 mt-4 border-t border-line pt-2">
            {route.steps.map((s, i) => (
              <li key={i}>
                <button type="button" onClick={() => onStep(s.at)} className="flex min-h-11 w-full items-center gap-3 rounded-lg px-2 py-2 text-left text-sm transition-colors hover:bg-surface">
                  <span className="min-w-0 flex-1">{s.text}</span>
                  <span className="text-muted tabular-nums">{meters(s.m)}</span>
                </button>
              </li>
            ))}
            <li className="flex min-h-11 items-center gap-3 px-2 text-sm font-medium">Tiba di {names.to}</li>
          </ol>
        </>
      )}
    </div>
  );
}
