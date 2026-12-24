"use client";

import { useId, useState, type KeyboardEvent, type ReactNode } from "react";
import Icon from "../Icon";
import { score } from "@/lib/search";
import type { CampusId } from "@/data/kampus";
import type { Spot } from "@/lib/map-url";
import type { Place, Street } from "./shared";

type Option = { key: string; title: string; sub: string; mark: ReactNode; spot: Spot };

const dot = (name: "pin" | "locate" | "reset") => (
  <span className="grid size-7 shrink-0 place-items-center text-muted">
    <Icon name={name} />
  </span>
);

/** Kolom cari dengan saran: gedung, singkatan, program studi, dan nama jalan. */
export default function Search({
  label,
  placeholder,
  value = "",
  campus,
  places,
  streets,
  recent = [],
  me = false,
  autoFocus,
  onPick,
}: {
  label: string;
  placeholder: string;
  value?: string; // nama tempat yang sedang terpilih
  campus: CampusId; // kampus yang sedang tampil; hasil dari kampus lain ditaruh sesudahnya dan diberi nama kampusnya
  places: Place[];
  streets: Street[];
  recent?: string[]; // id, ditawarkan selama kolom masih kosong
  me?: boolean; // tawarkan "Lokasi saya"
  autoFocus?: boolean;
  onPick: (spot: Spot) => void;
}) {
  const list = useId();
  const [text, setText] = useState<string | null>(null); // null = tidak sedang mengetik, tampilkan `value`
  const [index, setIndex] = useState(0);
  const open = text !== null;

  const far = (p: Place | Street) => Number(p.campus !== campus);
  const where = (p: Place | Street) => (far(p) ? ` · ${p.campusName}` : "");
  const placeOption = (p: Place, sub = `${p.label} · ${p.street}`): Option => ({ key: p.id, title: p.name, sub: sub + where(p), mark: p.badge, spot: { id: p.id } });
  const options: Option[] = [];
  if (open) {
    if (me && !text) options.push({ key: "saya", title: "Lokasi saya", sub: "Memakai GPS perangkat ini", mark: dot("locate"), spot: "saya" });
    if (text) {
      const found = places
        .map((p) => ({ p, s: score(text, p.name, [...p.aliases, p.label]), prodi: p.prodi.find((x) => score(text, x.name) !== null) }))
        .filter((r) => r.s !== null || r.prodi)
        .sort((a, b) => (a.s ?? 4) - (b.s ?? 4) || far(a.p) - far(b.p));
      options.push(...found.map(({ p, s, prodi }) => placeOption(p, s === null && prodi ? `Tempat kuliah ${prodi.name}` : undefined)));
      options.push(
        ...streets
          .filter((s) => score(text, s.name) !== null)
          .sort((a, b) => far(a) - far(b))
          .map((s) => ({ key: `${s.name} ${s.campus}`, title: s.name, sub: `Jalan${where(s)}`, mark: dot("pin"), spot: { p: s.at } })),
      );
    } else options.push(...recent.flatMap((id) => places.find((p) => p.id === id) ?? []).map((p) => ({ ...placeOption(p), mark: dot("reset") })));
  }
  const shown = options.slice(0, 8);

  const pick = (o: Option) => {
    setText(null);
    onPick(o.spot);
  };
  const key = (e: KeyboardEvent<HTMLInputElement>) => {
    const move = { ArrowDown: 1, ArrowUp: -1 }[e.key];
    if (move && shown.length) {
      e.preventDefault();
      setIndex((index + move + shown.length) % shown.length);
    } else if (e.key === "Enter" && shown[index]) {
      e.preventDefault();
      pick(shown[index]);
      e.currentTarget.blur();
    } else if (e.key === "Escape") {
      setText(null);
      e.currentTarget.blur();
    }
  };

  return (
    <div className="relative flex-1">
      <span className="pointer-events-none absolute inset-y-0 left-3 grid place-items-center text-muted">
        <Icon name="search" />
      </span>
      <input
        type="text"
        role="combobox"
        aria-label={label}
        aria-expanded={open}
        aria-controls={list}
        aria-autocomplete="list"
        aria-activedescendant={open && shown[index] ? `${list}-${index}` : undefined}
        autoComplete="off"
        spellCheck={false}
        enterKeyHint="search"
        placeholder={placeholder}
        autoFocus={autoFocus}
        value={text ?? value}
        onFocus={(e) => {
          setText("");
          setIndex(0);
          // Di HP kolom ini berada di lembar bawah: naikkan supaya sarannya tidak tertutup papan ketik.
          if (window.matchMedia("(width < 64rem)").matches) e.currentTarget.scrollIntoView({ block: "start" });
        }}
        onBlur={() => setText(null)}
        onChange={(e) => {
          setText(e.target.value);
          setIndex(0);
        }}
        onKeyDown={key}
        className="h-11 w-full rounded-lg border border-line bg-card pr-3 pl-9 text-base text-ink transition-colors placeholder:text-muted hover:border-muted sm:text-sm"
      />
      <ul
        id={list}
        role="listbox"
        aria-label={label}
        hidden={!open || (!shown.length && !text)}
        onPointerDown={(e) => e.preventDefault()} // jangan sampai kolom kehilangan fokus sebelum pilihan diklik
        className="absolute inset-x-0 top-full z-30 mt-1 max-h-96 overflow-y-auto rounded-xl border border-line bg-card p-1 shadow-lg"
      >
        {shown.map((o, i) => (
          <li
            key={o.key}
            id={`${list}-${i}`}
            role="option"
            aria-selected={i === index}
            onClick={() => {
              pick(o);
              (document.activeElement as HTMLElement | null)?.blur();
            }}
            onPointerMove={() => setIndex(i)}
            className="flex min-h-12 cursor-pointer items-center gap-3 rounded-lg px-2 py-1.5 aria-selected:bg-surface"
          >
            {o.mark}
            <span className="min-w-0">
              <span className="block truncate text-sm font-medium">{o.title}</span>
              <span className="block truncate text-sm text-muted">{o.sub}</span>
            </span>
          </li>
        ))}
        {!shown.length && text && (
          <li role="option" aria-selected={false} aria-disabled="true" className="px-3 py-3 text-sm text-muted">
            Tidak ada gedung, prodi, atau jalan dengan kata itu
          </li>
        )}
      </ul>
    </div>
  );
}
