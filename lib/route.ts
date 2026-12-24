import { roads } from "../data/jalan.ts";
import { campusAt } from "../data/kampus.ts";
import type { Pt } from "../data/osm.ts";

// Rute di jaringan jalan kampus. Ruas yang bertemu memakai titik yang sama persis, jadi titik itulah simpulnya.
// Jaringan kedua kampus terpisah: tidak ada rute di antara keduanya.

type Link = { to: string; m: number; name: string };
export type Snap = { p: Pt; a: string; b: string; name: string; d: number };
export type Step = { text: string; m: number; at: Pt };
export type Route = { pts: Pt[]; m: number; steps: Step[]; from: Snap; to: Snap };

const key = (p: Pt) => p.join();
const at = (k: string) => k.split(",").map(Number) as Pt;
const span = (a: Pt, b: Pt) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const label = (name: string) => name || "jalan kampus";

const graph = new Map(Object.values(roads).flatMap((list) => {
  const all = new Map<string, Link[]>();
  const add = (a: Pt, b: Pt, name: string) => all.set(key(a), [...(all.get(key(a)) ?? []), { to: key(b), m: span(a, b), name }]);
  for (const r of list)
    for (let i = 1; i < r.pts.length; i++) {
      add(r.pts[i - 1], r.pts[i], r.name ?? "");
      add(r.pts[i], r.pts[i - 1], r.name ?? "");
    }
  // Potongan jalan yang tidak tersambung ke jaringan utama dibuang, supaya selalu ada rute.
  let main = new Set<string>();
  const seen = new Set<string>();
  for (const start of all.keys()) {
    if (seen.has(start)) continue;
    const part = new Set([start]);
    for (const k of part) for (const l of all.get(k)!) part.add(l.to);
    part.forEach((k) => seen.add(k));
    if (part.size > main.size) main = part;
  }
  return [...all].filter(([k]) => main.has(k));
}));

const edges = [...graph].flatMap(([a, links]) => links.map((l) => ({ a, b: l.to, name: l.name, from: at(a), to: at(l.to) })));

/** Titik jalan terdekat. */
export function snap([x, z]: Pt): Snap {
  let best: Snap = { p: [x, z], a: "", b: "", name: "", d: Infinity };
  for (const { a, b, name, from: [ax, az], to: [bx, bz] } of edges) {
    const [ex, ez] = [bx - ax, bz - az];
    const t = Math.max(0, Math.min(1, ((x - ax) * ex + (z - az) * ez) / (ex * ex + ez * ez || 1)));
    const p: Pt = [ax + t * ex, az + t * ez];
    const d = span(p, [x, z]);
    if (d < best.d) best = { p, a, b, name, d };
  }
  return best;
}

/** Nama jalan bernama yang paling dekat, untuk keterangan titik bebas. */
export function streetNear([x, z]: Pt) {
  const s = snap([x, z]);
  return s.d < 60 ? label(s.name) : null;
}

const heading = (a: Pt, b: Pt) => Math.atan2(b[0] - a[0], a[1] - b[1]); // 0 = utara, searah jarum jam
const turn = (a: number, b: number) => Math.atan2(Math.sin(b - a), Math.cos(b - a));
const compass = ["utara", "timur laut", "timur", "tenggara", "selatan", "barat daya", "barat", "barat laut"];

function turnText(angle: number) {
  const [deg, side] = [(Math.abs(angle) * 180) / Math.PI, angle > 0 ? "kanan" : "kiri"];
  if (deg < 25) return "Lanjut lurus";
  if (deg < 50) return `Serong ${side}`;
  return deg > 160 ? "Putar balik" : `Belok ${side}`;
}

/** Rute terpendek lewat jalan kampus; null jika kedua titik berada di kampus yang berbeda. */
export function findRoute(start: Pt, end: Pt): Route | null {
  if (campusAt(start[0]) !== campusAt(end[0])) return null;
  const [from, to] = [snap(start), snap(end)];
  const [S, T] = ["S", "T"];
  const pos = (k: string) => (k === S ? from.p : k === T ? to.p : at(k));
  const links = (k: string): Link[] => {
    const join = (target: string, s: Snap): Link => ({ to: target, m: span(pos(k), pos(target)), name: s.name });
    const same = (from.a === to.a && from.b === to.b) || (from.a === to.b && from.b === to.a);
    if (k === S) return [join(from.a, from), join(from.b, from), ...(same ? [join(T, from)] : [])];
    return [...graph.get(k)!, ...(k === to.a || k === to.b ? [join(T, to)] : [])];
  };

  // ponytail: Dijkstra dengan pencarian minimum linear; cukup untuk ±340 simpul per kampus, pakai heap jika petanya jauh lebih besar.
  const cost = new Map([[S, 0]]);
  const back = new Map<string, { k: string; name: string }>();
  const open = new Set([S]);
  while (open.size) {
    let k = "";
    for (const o of open) if (!k || cost.get(o)! < cost.get(k)!) k = o;
    if (k === T) break;
    open.delete(k);
    for (const l of links(k)) {
      const c = cost.get(k)! + l.m;
      if (c >= (cost.get(l.to) ?? Infinity)) continue;
      cost.set(l.to, c);
      back.set(l.to, { k, name: l.name });
      open.add(l.to);
    }
  }

  const path: { k: string; name: string }[] = []; // name = jalan yang dilalui menuju k
  for (let k = T; k !== S; k = back.get(k)!.k) path.unshift({ k, name: back.get(k)!.name });
  const pts = [from.p, ...path.map((n) => pos(n.k))];

  const steps: Step[] = [];
  let last = 0; // arah masuk ke simpang
  path.forEach((n, i) => {
    const m = span(pts[i], pts[i + 1]);
    if (m < 0.5) return;
    const dir = heading(pts[i], pts[i + 1]);
    const prev = steps.at(-1);
    const angle = turn(last, dir);
    const junction = i > 0 && (graph.get(path[i - 1].k)?.length ?? 0) > 2;
    const renamed = i > 0 && n.name !== path[i - 1].name;
    if (!prev) {
      const way = compass[Math.round(((dir + 2 * Math.PI) % (2 * Math.PI)) / (Math.PI / 4)) % 8];
      steps.push({ text: `Ke arah ${way} lewat ${label(n.name)}`, m, at: pts[i] });
    } else if (renamed || (junction && Math.abs(angle) > 0.6)) {
      steps.push({ text: `${turnText(angle)}${renamed ? " ke" : ", tetap di"} ${label(n.name)}`, m, at: pts[i] });
    } else prev.m += m;
    last = dir;
  });
  return { pts, m: cost.get(T)!, steps, from, to };
}
