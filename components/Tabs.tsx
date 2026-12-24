"use client";

import { useId } from "react";
import * as m from "motion/react-m";

export type Tab<T extends string> = { value: T; label: string; count?: number };

/** Pilihan tunggal berderet. Latar pilihan aktif bergeser dari tombol ke tombol; di layar sempit deretnya digeser. */
export default function Tabs<T extends string>({ label, tabs, value, onChange, dark, className = "" }: {
  label: string;
  tabs: Tab<T>[];
  value: T;
  onChange: (value: T) => void;
  dark?: boolean;
  className?: string;
}) {
  const pill = useId();
  return (
    <m.div layoutScroll role="group" aria-label={label} className={`flex gap-1 overflow-x-auto overscroll-x-contain rounded-xl p-1 [scrollbar-width:none] ${dark ? "bg-white/10" : "bg-ink/5"} ${className}`}>
      {tabs.map((t) => {
        const on = t.value === value;
        return (
          <button key={t.value} type="button" aria-pressed={on} onClick={() => onChange(t.value)} className="relative min-h-11 shrink-0 grow cursor-pointer rounded-lg px-4 text-sm font-medium whitespace-nowrap focus-visible:-outline-offset-2">
            {on && <m.span layoutId={pill} className={`absolute inset-0 ${dark ? "bg-white" : "bg-brand"}`} style={{ borderRadius: 8 }} transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }} />}
            <span className={`relative transition-colors duration-300 ${on === !dark ? "text-white" : "text-ink"}`}>
              {t.label}
              {t.count !== undefined && <span className="ml-2 font-normal tabular-nums opacity-75">{t.count}</span>}
            </span>
          </button>
        );
      })}
    </m.div>
  );
}
