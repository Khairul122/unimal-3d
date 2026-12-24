import { clamp, fit, focal, groundAt, pin, project, sheetMatrix, step, wrap, type Frame, type View } from "@/lib/camera";
import type { Box } from "@/data/campus";
import type { Pt } from "@/data/osm";

// Mesin peta: satu kamera yang menggerakkan denah, pin, garis, dan (jika sudah dimuat) scene three.js.
// React menulis pin dan garis sebagai elemen dengan atribut data-*; mesin ini hanya memindahkannya tiap frame.

/** Scene 3D, didaftarkan oleh MapScene setelah three.js selesai dimuat. */
export type Scene = {
  height: (x: number, z: number) => number;
  render: (v: View, f: Frame, solid: number, level: number) => void;
};
export type Parts = Record<"stage" | "sheet" | "pins" | "lines" | "cover" | "compass" | "scale", HTMLElement | SVGElement>;
export type Events = {
  onTilt: (tilted: boolean) => void; // pindah antara 2D dan 3D; saat true scene 3D perlu dimuat
  onMenu: (at: { sx: number; sy: number; p: Pt } | null) => void;
};

const START: View = { x: 0, z: 0, d: 1700, phi: 0, theta: 0 };
// Di bawah FLAT peta sepenuhnya denah 2D, di atas SOLID sepenuhnya 3D (rad dari tegak lurus).
const FLAT = 0.08;
const SOLID = 0.6;
const SNAP = 0.26; // dilepas hampir tegak lurus: kembali ke 2D
const TILT = 1.02;
const TURN = -0.45;
const RATE = 7; // laju gerak halus, per detik
const DRAG = 5; // px; lebih dari ini berarti menggeser, bukan mengetuk
const PRESS = 550; // ms tekan lama untuk membuka menu
const SCALES = [5, 10, 20, 50, 100, 200, 500];

const smooth = (n: number, a: number, z: number) => {
  const t = Math.max(0, Math.min(1, (n - a) / (z - a)));
  return t * t * (3 - 2 * t);
};
const calm = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

type Grab = { mode: "pan" | "turn" | "two" | "pinch" | "tilt"; view: View; at: Pt | null; c: Pt; gap: number; angle: number; ys: number[] };
type Mark = { el: HTMLElement; x: number; z: number; y: number; r: number; label: HTMLElement | null; w: number; h: number; top: boolean };
type Line = { el: Element; pts: Pt[] };

export class Engine {
  private view = START;
  private goal: View | null = null;
  private anchor: { at: Pt; sx: number; sy: number } | null = null; // titik yang diam di bawah kursor saat memperbesar
  private frame: Frame = { w: 1, h: 1, cx: 0.5, cy: 0.5, aw: 1, ah: 1 };
  private far = 2500;
  private parts: Parts | null = null;
  private events: Events | null = null;
  private scene: Scene | null = null;
  private shown = 0; // 0–1, seberapa jauh scene 3D sudah dimunculkan setelah dimuat
  private aerial = false;
  private solid = 0;
  private level = 0;
  private raf = 0;
  private time = 0;
  private marks: Mark[] = [];
  private lines: Line[] = [];
  private pointers = new Map<number, Pt>();
  private grab: Grab | null = null;
  private dragged = false;
  private speed = { x: 0, z: 0, t: 0 };
  private press = 0;
  private tilted = false;
  private touched = false; // sudah digeser atau diarahkan; sebelum itu ukuran bingkai baru memuat ulang seluruh kampus

  box: Box; // area kampus yang sedang ditampilkan
  constructor(box: Box) {
    this.box = box;
  }

  /** Pindah ke kampus lain: seluruh areanya tampil, kemiringannya tetap. Mengembalikan false jika kampusnya sama. */
  setBox(box: Box) {
    if (box === this.box) return false;
    this.box = box;
    const { phi, theta } = this.next;
    this.goal = this.anchor = null;
    this.touched = phi > 0;
    this.far = this.whole().d * 1.25;
    this.view = this.limit(this.whole({ ...START, phi, theta }));
    this.shape();
    this.invalidate();
    return true;
  }

  private shape() {
    const b = this.box;
    if (this.parts) Object.assign(this.parts.sheet.style, { width: `${b.maxX - b.minX}px`, height: `${b.maxZ - b.minZ}px` });
  }

  /* ---- Pemasangan ---- */

  attach(parts: Parts, events: Events) {
    this.parts = parts;
    this.events = events;
    const { stage, sheet, cover } = parts;
    Object.assign(sheet.style, { inset: "0 auto auto 0", transformOrigin: "0 0" });
    this.shape();
    const off = new AbortController();
    const on = { signal: off.signal };
    const el = stage as HTMLElement;
    el.addEventListener("pointerdown", this.down, on);
    el.addEventListener("pointermove", this.move, on);
    el.addEventListener("pointerup", this.up, on);
    el.addEventListener("pointercancel", this.up, on);
    el.addEventListener("wheel", this.wheel, { ...on, passive: false });
    el.addEventListener("dblclick", this.double, on);
    el.addEventListener("contextmenu", this.context, on);
    el.addEventListener("keydown", this.key, on);
    el.addEventListener("dragstart", (e) => e.preventDefault(), on);
    const size = new ResizeObserver(this.resize);
    size.observe(stage);
    size.observe(cover);
    this.resize();
    return () => {
      off.abort();
      size.disconnect();
      cancelAnimationFrame(this.raf);
      this.raf = 0;
      this.parts = null;
    };
  }

  private resize = () => {
    if (!this.parts) return;
    const { clientWidth: w, clientHeight: h } = this.parts.stage;
    const ah = h - (this.parts.cover as HTMLElement).offsetHeight; // bagian bawah tertutup lembar daftar di HP
    if (!w || !h) return;
    this.frame = { w, h, cx: w / 2, cy: ah / 2, aw: w, ah };
    const whole = this.whole();
    this.far = whole.d * 1.25;
    if (!this.touched) this.view = whole;
    this.view = this.limit(this.view);
    this.draw(); // langsung, supaya tidak ada satu frame dengan ukuran lama
  };

  setScene(scene: Scene | null) {
    this.scene = scene;
    if (!scene) this.shown = 0;
    this.invalidate();
  }

  setAerial(on: boolean) {
    this.aerial = on;
    this.invalidate();
  }

  /** Baca ulang pin dan garis setelah React mengubahnya. */
  sync() {
    if (!this.parts) return;
    this.marks = [...this.parts.pins.children].map((c) => {
      const el = c as HTMLElement;
      const label = el.querySelector<HTMLElement>("[data-label]");
      const [x, z, y, r] = [el.dataset.x, el.dataset.z, el.dataset.y, el.dataset.r].map((n) => Number(n ?? 0));
      return { el, x, z, y, r, label, w: label?.offsetWidth ?? 0, h: label?.offsetHeight ?? 0, top: el.dataset.top !== undefined };
    });
    this.marks.sort((p, q) => Number(q.top) - Number(p.top)); // label tempat terpilih mendapat ruang lebih dulu
    this.lines = [...this.parts.lines.querySelectorAll("[data-pts]")].map((el) => ({ el, pts: JSON.parse(el.getAttribute("data-pts")!) }));
    this.invalidate();
  }

  /** Benar jika gerakan terakhir berupa geseran, jadi klik yang menyusulnya bukan pilihan. */
  moved() {
    return this.dragged;
  }

  /* ---- Perintah ---- */

  private limit = (v: View) => clamp(v, this.box, this.far);

  private whole(from = START) {
    const b = this.box;
    return fit(from, this.frame, [[b.minX, b.minZ], [b.maxX, b.minZ], [b.maxX, b.maxZ], [b.minX, b.maxZ]], 1);
  }

  private go(goal: View, instant = false) {
    this.touched = true;
    this.anchor = null;
    this.goal = this.limit(goal);
    if (instant) {
      this.view = this.goal;
      this.goal = null;
    }
    this.invalidate();
  }

  private get next() {
    return this.goal ?? this.view;
  }

  /** Dekatkan ke satu titik; tidak pernah menjauh dari perbesaran yang sedang dipakai. */
  focus([x, z]: Pt, instant = false) {
    this.go({ ...this.next, x, z, d: Math.min(this.next.d, 420) }, instant);
  }

  fit(pts: Pt[], instant = false) {
    const v = fit(this.next, this.frame, pts, 0.7);
    this.go({ ...v, d: Math.max(v.d, 200) }, instant);
  }

  home() {
    this.go(this.whole());
  }

  zoom(k: number) {
    this.go({ ...this.next, d: this.next.d * k });
  }

  /** Tombol 2D/3D. */
  tilt(on: boolean) {
    const v = this.next;
    if (on === v.phi > SNAP) return;
    this.go(on ? { ...v, phi: TILT, theta: Math.abs(v.theta) < 0.01 ? TURN : v.theta } : { ...v, phi: 0, theta: 0 });
  }

  north() {
    this.go({ ...this.next, theta: 0 });
  }

  /** Titik tanah di tengah bagian peta yang terlihat. */
  center(): Pt {
    return [this.next.x, this.next.z];
  }

  /** Titik tanah di bawah posisi pointer, mengikuti kontur saat 3D. */
  pointAt(e: { clientX: number; clientY: number }): Pt | null {
    const [sx, sy] = this.local(e);
    let p = groundAt(this.view, this.frame, sx, sy);
    for (let i = 0; p && i < 4 && this.solid > 0; i++) p = groundAt(this.view, this.frame, sx, sy, this.lift(p[0], p[1]) - this.level);
    return p;
  }

  /* ---- Gerakan tangan ---- */

  private local(e: { clientX: number; clientY: number }): Pt {
    const r = this.parts!.stage.getBoundingClientRect();
    return [e.clientX - r.left, e.clientY - r.top];
  }

  private regrab(turning = false) {
    const pts = [...this.pointers.values()];
    if (!pts.length) return void (this.grab = null);
    const [p, q] = [pts[0], pts[1] ?? pts[0]];
    const c: Pt = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2];
    this.grab = {
      mode: pts.length > 1 ? "two" : turning ? "turn" : "pan",
      view: this.view,
      at: groundAt(this.view, this.frame, ...c),
      c,
      gap: Math.hypot(p[0] - q[0], p[1] - q[1]),
      angle: Math.atan2(q[1] - p[1], q[0] - p[0]),
      ys: [p[1], q[1]],
    };
  }

  private down = (e: PointerEvent) => {
    if (e.button === 1) return;
    this.events?.onMenu(null);
    this.goal = this.anchor = null;
    if (!this.pointers.size) this.dragged = false;
    this.pointers.set(e.pointerId, this.local(e));
    this.speed = { x: 0, z: 0, t: 0 };
    this.regrab(e.button === 2 || e.ctrlKey || e.metaKey || e.shiftKey);
    clearTimeout(this.press);
    if (e.pointerType !== "mouse" && this.pointers.size === 1)
      this.press = window.setTimeout(() => {
        this.dragged = true; // ketukan yang menyusul tidak lagi memilih gedung
        this.pointers.clear();
        this.grab = null;
        this.menu(e);
      }, PRESS);
  };

  private move = (e: PointerEvent) => {
    const g = this.grab;
    if (!g || !this.pointers.has(e.pointerId)) return;
    this.pointers.set(e.pointerId, this.local(e));
    const pts = [...this.pointers.values()];
    const [p, q] = [pts[0], pts[1] ?? pts[0]];
    const c: Pt = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2];
    const [dx, dy] = [c[0] - g.c[0], c[1] - g.c[1]];
    if (!this.dragged) {
      if (pts.length < 2 && Math.hypot(dx, dy) < DRAG) return;
      this.dragged = true;
      clearTimeout(this.press);
      (this.parts!.stage as HTMLElement).setPointerCapture(e.pointerId);
    }
    const before = this.view;
    const { view } = g;
    const turned = wrap(Math.atan2(q[1] - p[1], q[0] - p[0]) - g.angle);
    if (g.mode === "two") {
      // Dua jari naik atau turun bersama = memiringkan; selain itu mencubit, memutar, dan menggeser.
      const [a, z] = [p[1] - g.ys[0], q[1] - g.ys[1]];
      const gap = Math.abs(Math.hypot(p[0] - q[0], p[1] - q[1]) - g.gap);
      if (a * z > 0 && Math.min(Math.abs(a), Math.abs(z)) > 8 && gap < 12 && Math.abs(dy) > 2 * Math.abs(dx)) g.mode = "tilt";
      else if (gap > 14 || Math.abs(turned) > 0.17 || Math.hypot(dx, dy) > 24) g.mode = "pinch";
      else return;
    }
    if (g.mode === "turn") this.view = this.limit({ ...view, theta: view.theta - dx * 0.006, phi: view.phi - dy * 0.006 });
    else if (g.mode === "tilt") this.view = this.limit({ ...view, phi: view.phi - dy * 0.007 });
    else {
      let v = view;
      if (g.mode === "pinch") {
        const free = Math.sign(turned) * Math.max(0, Math.abs(turned) - 0.17); // memutar baru terasa setelah ±10°
        v = this.limit({ ...v, d: (v.d * g.gap) / Math.max(20, Math.hypot(p[0] - q[0], p[1] - q[1])), theta: v.theta + free });
      }
      // Tanah yang dipegang tetap di bawah jari; jika yang dipegang langit, geser relatif terhadap tengah peta.
      const f = this.frame;
      this.view = this.limit(g.at ? pin(v, f, g.at, ...c) : pin(v, f, [view.x, view.z], f.cx + dx, f.cy + dy));
      const t = performance.now();
      const dt = Math.max(1, t - this.speed.t) / 1000;
      const mix = (old: number, now: number) => old * 0.6 + (now / dt) * 0.4;
      this.speed = this.speed.t ? { x: mix(this.speed.x, this.view.x - before.x), z: mix(this.speed.z, this.view.z - before.z), t } : { x: 0, z: 0, t };
    }
    this.touched = true;
    this.invalidate();
  };

  private up = (e: PointerEvent) => {
    clearTimeout(this.press);
    if (!this.pointers.delete(e.pointerId)) return;
    const mode = this.grab?.mode;
    this.regrab();
    if (this.pointers.size || !this.dragged) return;
    const v = this.view;
    if (v.phi > 0 && v.phi < SNAP) return this.go({ ...v, phi: 0, theta: Math.abs(v.theta) < 0.2 ? 0 : v.theta });
    // Lepas sambil bergerak: peta meluncur sebentar, lajunya sambung dengan geseran terakhir.
    const { x, z, t } = this.speed;
    if (mode === "pan" && performance.now() - t < 60 && !calm()) this.go({ ...v, x: v.x + x / RATE, z: v.z + z / RATE });
  };

  private toward(k: number, e: { clientX: number; clientY: number }) {
    const [sx, sy] = this.local(e);
    const at = groundAt(this.view, this.frame, sx, sy);
    const d = this.next.d * k;
    if (!at) return this.zoom(k);
    this.go({ ...this.view, d });
    this.anchor = { at, sx, sy };
  }

  private wheel = (e: WheelEvent) => {
    e.preventDefault();
    const lines = e.deltaMode === 1 ? 24 : 1;
    this.toward(Math.exp(Math.max(-240, Math.min(240, e.deltaY * lines)) * (e.ctrlKey ? 0.01 : 0.0022)), e);
  };

  private double = (e: MouseEvent) => {
    if (!(e.target as Element).closest("button")) this.toward(0.5, e);
  };

  private menu(e: { clientX: number; clientY: number }) {
    const p = this.pointAt(e);
    const [sx, sy] = this.local(e);
    if (p) this.events?.onMenu({ sx, sy, p });
  }

  private context = (e: MouseEvent) => {
    e.preventDefault();
    if (this.dragged || (e as PointerEvent).pointerType === "touch") return;
    this.pointers.clear();
    this.grab = null;
    const r = this.parts!.stage.getBoundingClientRect();
    this.menu(e.button === 2 ? e : { clientX: r.left + this.frame.cx, clientY: r.top + this.frame.cy }); // tombol menu di papan ketik
  };

  private key = (e: KeyboardEvent) => {
    if (e.target !== this.parts?.stage || e.ctrlKey || e.metaKey || e.altKey) return;
    const v = this.next;
    const [dx, dy] = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key] ?? [0, 0];
    if (dx || dy) {
      const p = groundAt(v, this.frame, this.frame.cx + dx * 90, this.frame.cy + dy * 90);
      if (e.shiftKey) this.go({ ...v, theta: v.theta + dx * 0.26, phi: v.phi - dy * 0.17 });
      else if (p) this.go({ ...v, x: p[0], z: p[1] });
    } else if (e.key === "+" || e.key === "=") this.zoom(0.65);
    else if (e.key === "-") this.zoom(1 / 0.65);
    else if (e.key === "Home" || e.key === "0") this.home();
    else return;
    e.preventDefault();
  };

  /* ---- Gambar ---- */

  private lift = (x: number, z: number) => (this.scene && this.solid > 0 ? this.scene.height(x, z) * this.solid : 0);

  invalidate() {
    if (!this.raf && this.parts) this.raf = requestAnimationFrame(this.tick);
  }

  private tick = (now: number) => {
    this.raf = 0;
    const dt = Math.min(0.05, (now - this.time) / 1000);
    this.time = now;
    if (this.goal) {
      const k = calm() ? 1 : 1 - Math.exp(-RATE * dt);
      const { goal, anchor: a, view } = this;
      if (a) {
        const d = view.d * (goal.d / view.d) ** k;
        this.view = this.limit(pin({ ...view, d }, this.frame, a.at, a.sx, a.sy));
        if (Math.abs(goal.d / d - 1) < 0.002) this.goal = this.anchor = null;
      } else {
        const v = (this.view = step(view, goal, k));
        if (v.x === goal.x && v.z === goal.z && v.d === goal.d && v.phi === goal.phi && v.theta === wrap(goal.theta)) this.goal = null;
      }
      this.invalidate();
    }
    if (this.scene && this.shown < 1) {
      this.shown = calm() ? 1 : Math.min(1, this.shown + dt / 0.35);
      this.invalidate();
    }
    this.draw();
  };

  private draw() {
    const { parts, view: v, frame: f } = this;
    if (!parts) return;
    this.solid = (this.aerial ? 1 : smooth(v.phi, FLAT, SOLID)) * this.shown;
    this.level = this.lift(v.x, v.z);
    const { solid, level } = this;

    // Denah menutup scene sampai scene di bawahnya penuh, supaya tidak ada saat keduanya tembus pandang.
    const flat = 1 - smooth(solid, 0.3, 0.85);
    Object.assign(parts.sheet.style, { transform: sheetMatrix(v, f, this.box, level), opacity: flat, visibility: flat > 0 ? "visible" : "hidden" });
    this.scene?.render(v, f, solid, level);

    parts.pins.style.setProperty("--k", String(solid));
    const spots = this.marks.map((m) => {
      const [x, y, depth] = project(v, f, m.x, solid ? this.lift(m.x, m.z) + m.y * solid : 0, m.z, level);
      const seen = depth > 5 && x > -60 && x < f.w + 60 && y > -40 && y < f.h + 60;
      return { m, x, y: y - 26 * solid, foot: y, depth, seen: seen && !m.el.hidden };
    });
    const boxes = spots.filter((s) => s.seen && s.m.label).map((s) => ({ s, box: [s.x - 15, s.y - 15, s.x + 15, s.y + 15] }));
    const hit = (p: number[], q: number[]) => p[0] < q[2] && p[2] > q[0] && p[1] < q[3] && p[3] > q[1];
    const placed: number[][] = [];
    for (const s of spots) {
      const { m } = s;
      m.el.style.visibility = s.seen ? "visible" : "hidden";
      if (!s.seen) continue;
      m.el.style.transform = `translate(${s.x.toFixed(1)}px, ${s.foot.toFixed(1)}px)`;
      m.el.style.zIndex = m.top ? "99999" : String(Math.round(5e6 / s.depth) % 99999);
      if (m.r) m.el.style.setProperty("--r", `${((m.r * focal(f)) / s.depth).toFixed(1)}px`);
      if (!m.label) continue;
      const box = [s.x + 18, s.y - m.h / 2, s.x + 18 + m.w, s.y + m.h / 2];
      const free = m.top || (!placed.some((p) => hit(p, box)) && !boxes.some((o) => o.s !== s && hit(o.box, box)));
      if (free) placed.push(box);
      m.el.toggleAttribute("data-crowded", !free);
    }

    for (const { el, pts } of this.lines) el.setAttribute("d", this.path(pts));
    parts.compass.style.setProperty("--turn", `${v.theta}rad`);
    parts.compass.toggleAttribute("data-north", Math.abs(v.theta) < 0.01);

    const perMeter = focal(f) / v.d;
    const m = SCALES.findLast((n) => n * perMeter <= 110) ?? SCALES[0];
    parts.scale.style.width = `${(m * perMeter).toFixed(1)}px`;
    const text = `${m} m`;
    if (parts.scale.textContent !== text) parts.scale.textContent = text;

    const tilted = (this.goal ?? v).phi > SNAP;
    if (tilted !== this.tilted) this.events?.onTilt((this.tilted = tilted));
  }

  /** Garis dunia ke path SVG; bagian di belakang kamera dipotong. */
  private path(pts: Pt[]) {
    const { view: v, frame: f, level } = this;
    const near = 4;
    let out = "";
    let pen = false;
    let last: { p: Pt; y: number; depth: number } | null = null;
    const draw = (x: number, y: number, z: number) => {
      const [sx, sy] = project(v, f, x, y, z, level);
      out += `${pen ? "L" : "M"}${sx.toFixed(1)} ${sy.toFixed(1)}`;
      pen = true;
    };
    for (const p of pts) {
      const y = this.solid ? this.lift(...p) + 0.5 * this.solid : 0;
      const depth = project(v, f, p[0], y, p[1], level)[2];
      if (last && depth > near !== last.depth > near) {
        const t = (near - last.depth) / (depth - last.depth);
        draw(last.p[0] + (p[0] - last.p[0]) * t, last.y + (y - last.y) * t, last.p[1] + (p[1] - last.p[1]) * t);
      }
      if (depth > near) draw(p[0], y, p[1]);
      else pen = false;
      last = { p, y, depth };
    }
    return out;
  }
}
