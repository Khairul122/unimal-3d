"use client";

import * as m from "motion/react-m";

const grow = { wait: { scaleX: 0, transition: { duration: 0 } }, shown: { scaleX: 1, transition: { duration: 1.2, ease: [0.16, 1, 0.3, 1] as const } } };

/** Batang persentase yang tumbuh dari kiri. Dipakai di dalam `Reveal`. */
export default function Quota({ rows }: { rows: { label: string; value: number }[] }) {
  return (
    <ul className="mt-6 space-y-5">
      {rows.map((r) => (
        <li key={r.label}>
          <div className="flex items-baseline justify-between text-sm">
            <span>{r.label}</span>
            <span className="text-xl font-medium tabular-nums">{r.value}%</span>
          </div>
          <div className="mt-2 h-2 rounded-r-[4px] bg-ink/10">
            <m.div className="h-full origin-left rounded-r-[4px] bg-accent" style={{ width: `${r.value}%` }} variants={grow} data-enter="" />
          </div>
        </li>
      ))}
    </ul>
  );
}
