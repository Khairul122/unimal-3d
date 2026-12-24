"use client";

import { useState } from "react";
import { AnimatePresence } from "motion/react";
import * as m from "motion/react-m";
import { antarkampus, asal, jalur, pantai, tinggi, tujuan, type Asal, type Tujuan } from "@/data/kedatangan";
import Action from "../home/Action";
import Tabs from "../Tabs";

const EASE = [0.16, 1, 0.3, 1] as const;
const tempat = { ...asal, ...tujuan };
const semuaJalur = [antarkampus, ...Object.values(jalur).flatMap((j) => Object.values(j))];

// Letak nama di peta: di laut untuk Reuleut, di daratan untuk yang lain, supaya tidak menimpa jalan.
const nama: Record<Asal, { x: number; y: number; anchor: "start" | "middle" | "end" }> = {
  bandara: { x: 40, y: 268, anchor: "start" },
  reuleut: { x: 240, y: 118, anchor: "middle" },
  bukit: { x: 550, y: 330, anchor: "middle" },
  terminal: { x: 880, y: 508, anchor: "end" },
};

/** Peta kedatangan: pilih kampus dan titik berangkat, rutenya tergambar dari asal ke tujuan. */
export default function Arrival() {
  const [to, setTo] = useState<Tujuan>("bukit");
  const [from, setFrom] = useState<Asal>("bandara");
  const other: Tujuan = to === "bukit" ? "reuleut" : "bukit";
  const between = from === "bukit" || from === "reuleut";
  const route = between ? antarkampus : jalur[from][to];
  const back = from === "bukit"; // garis antarkampus digambar dari Reuleut; dari Bukit Indah arahnya dibalik
  const id = `${from}-${to}`;
  return (
    <div className="grid items-center gap-x-14 gap-y-10 lg:grid-cols-[1fr_1.9fr]">
      <div>
        <p className="mb-2 text-sm text-white/75">Kampus tujuan</p>
        <Tabs
          dark
          label="Kampus tujuan"
          value={to}
          onChange={(v) => {
            setTo(v);
            if (between) setFrom(to); // antarkampus: tujuan lama menjadi titik berangkat
          }}
          tabs={[
            { value: "bukit", label: "Bukit Indah" },
            { value: "reuleut", label: "Reuleut" },
          ]}
        />
        <p className="mt-6 mb-2 text-sm text-white/75">Berangkat dari</p>
        <Tabs
          dark
          label="Berangkat dari"
          value={from}
          onChange={setFrom}
          tabs={[
            { value: "bandara", label: "Bandara" },
            { value: "terminal", label: "Terminal" },
            { value: other, label: tujuan[other].nama.replace("Kampus ", "") },
          ]}
        />
        <div role="status">
          <dl className="mt-10 flex gap-12">
            {[
              ["Jarak", route.km.toLocaleString("id-ID"), "km"],
              ["Waktu tempuh", String(route.menit), "menit"],
            ].map(([label, value, unit]) => (
              <div key={label}>
                <dt className="text-sm text-white/75">{label}</dt>
                <dd className="mt-1 flex items-baseline gap-2">
                  <span className="relative grid overflow-hidden font-display text-5xl leading-[1.15] tracking-[-0.04em] tabular-nums lg:text-6xl">
                    <AnimatePresence initial={false} mode="popLayout">
                      <m.span key={value} initial={{ y: "100%" }} animate={{ y: "0%" }} exit={{ y: "-100%" }} transition={{ duration: 0.7, ease: EASE }}>
                        {value}
                      </m.span>
                    </AnimatePresence>
                  </span>
                  <span className="text-white/80">{unit}</span>
                </dd>
              </div>
            ))}
          </dl>
        </div>
        <Action href={`https://www.google.com/maps/dir/?api=1&origin=${tempat[from].lokasi}&destination=${tempat[to].lokasi}`} tone="gold" icon="route" className="mt-8">
          Buka rute di Google Maps
        </Action>
        <p className="mt-6 text-sm text-pretty text-white/75">Dengan mobil lewat rute tercepat, tanpa menghitung kemacetan</p>
      </div>

      <svg viewBox={`0 0 1000 ${tinggi}`} role="img" aria-label={`Peta rute dari ${tempat[from].nama} ke ${tempat[to].nama}, ${route.km.toLocaleString("id-ID")} km`} className="w-full overflow-hidden rounded-xl border border-white/15">
        <path d={`${pantai} -313 ${tinggi + 80} 1298 ${tinggi + 80}Z`} className="fill-white/10 stroke-white/40" strokeWidth={1.5} />
        <text x={760} y={80} textAnchor="middle" className="fill-white/60 text-[30px] lg:text-[18px]">
          Selat Malaka
        </text>
        <g fill="none" strokeLinejoin="round" className="stroke-white/25" strokeWidth={3}>
          {semuaJalur.map((j) => (
            <path key={j.d} d={j.d} />
          ))}
        </g>
        <AnimatePresence initial={false}>
          <m.g key={id} exit={{ opacity: 0, transition: { duration: 0.25 } }}>
            <m.path
              d={route.d}
              fill="none"
              strokeWidth={6}
              strokeLinejoin="round"
              strokeLinecap="round"
              className="stroke-gold"
              initial={{ pathLength: 0, pathOffset: back ? 1 : 0 }}
              animate={{ pathLength: 1, pathOffset: 0 }}
              transition={{ duration: 1.6, ease: "easeInOut" }}
            />
            {/* Titik yang berjalan menyusuri rute bersama garisnya. */}
            <m.circle
              r={9}
              className="fill-white"
              style={{ offsetPath: `path("${route.d}")` }}
              initial={{ offsetDistance: back ? "100%" : "0%" }}
              animate={{ offsetDistance: back ? "0%" : "100%" }}
              transition={{ duration: 1.6, ease: "easeInOut" }}
            />
          </m.g>
        </AnimatePresence>
        {(Object.keys(tempat) as Asal[]).map((k) => {
          const [x, y] = tempat[k].at;
          const used = k === from || k === to;
          return (
            <g key={k}>
              <m.circle cx={x} cy={y} className="fill-brand" strokeWidth={5} initial={false} animate={{ r: used ? 13 : 8, stroke: k === to ? "#e3a413" : "#ffffff" }} transition={{ duration: 0.5, ease: EASE }} />
              <m.text x={nama[k].x} y={nama[k].y} textAnchor={nama[k].anchor} className="fill-white text-[32px] font-medium lg:text-[20px]" initial={false} animate={{ opacity: used ? 1 : 0.65 }}>
                {tempat[k].nama}
              </m.text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}
