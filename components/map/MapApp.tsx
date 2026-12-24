"use client";

import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import Icon from "../Icon";
import { fromLatLng, googleRoute, latLngText, meters } from "@/lib/geo";
import { pageUrl, parsePage, type Page, type Spot } from "@/lib/map-url";
import { campusAt, type CampusId } from "@/data/kampus";
import type { Pt } from "@/data/osm";
import { Engine } from "./engine";
import type { Mode } from "./Directions";
import PlaceCard, { Coordinates, PlaceFacts, PointActions } from "./PlaceCard";
import Search from "./Search";
import Stage, { Mark, type MenuItem } from "./Stage";
import { BackBar, button, span, useStored, type MapSite, type Me, type Place, type Street } from "./shared";

const Directions = dynamic(() => import("./Directions"), { ssr: false });
type Nav = typeof import("@/lib/route");

const SAVED = "tersimpan"; // kategori semu untuk tempat yang disimpan pengunjung
const NEAR = 400; // m di luar batas kampus yang masih dianggap berada di peta

// Alamat halaman adalah sumber isi panel. `navigation` juga mengabarkan perpindahan dari <Link> Next ke #id lain.
const MOVED = "peta-alamat";
const watchUrl = (cb: () => void) => {
  const nav = (window as { navigation?: EventTarget }).navigation;
  nav?.addEventListener("currententrychange", cb);
  const names = ["popstate", "hashchange", MOVED];
  names.forEach((n) => window.addEventListener(n, cb));
  return () => {
    nav?.removeEventListener("currententrychange", cb);
    names.forEach((n) => window.removeEventListener(n, cb));
  };
};
const visit = (next: Page, replace = false) => {
  window.history[replace ? "replaceState" : "pushState"](null, "", window.location.pathname + pageUrl(next));
  window.dispatchEvent(new Event(MOVED));
};
const readUrl = () => (window.location.pathname.startsWith("/peta") ? window.location.href : "/peta/");

export default function MapApp({
  sites,
  places,
  streets,
  categories,
}: {
  sites: MapSite[];
  places: Place[];
  streets: Street[];
  categories: { id: string; label: string }[];
}) {
  const router = useRouter();
  const [engine] = useState(() => new Engine(sites[0].bounds));
  const root = useRef<HTMLElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const [nav, setNav] = useState<Nav | null>(null); // jaringan jalan, dimuat saat rute atau titik bebas dibuka
  const [me, setMe] = useState<Me | null>(null);
  const [locating, setLocating] = useState<"" | "on" | "denied">("");
  const watch = useRef<number | null>(null);
  const [mode, setMode] = useState<Mode>("jalan");
  const [tool, setTool] = useState<"" | "ukur" | "tur">("");
  const [ruler, setRuler] = useState<Pt[]>([]);
  const [notice, setNotice] = useState("");
  const [saved, setSaved] = useStored("unimal-peta-tersimpan");
  const [recent, setRecent] = useStored("unimal-peta-terakhir");

  const find = useCallback((id?: string) => places.find((p) => p.id === id), [places]);
  const siteOf = useCallback((id: CampusId) => sites.find((s) => s.id === id)!, [sites]);
  const onMap = useCallback(
    ([x, z]: Pt, margin: number) => {
      const { minX, minZ, maxX, maxZ } = siteOf(campusAt(x)).bounds;
      return x > minX - margin && x < maxX + margin && z > minZ - margin && z < maxZ + margin;
    },
    [siteOf],
  );

  /* ---- Isi panel mengikuti alamat ---- */

  const href = useSyncExternalStore(watchUrl, readUrl, () => "/peta/");
  const page = useMemo((): Page => {
    const p = parsePage(href);
    const known = (s?: Spot) => (typeof s === "object" && ("id" in s ? !find(s.id) : !onMap(s.p, NEAR)) ? undefined : s);
    if (p.view === "rute") return { ...p, from: known(p.from), to: known(p.to) };
    if (p.view === "tempat" && !find(p.id)) return { view: "daftar" };
    if (p.view === "titik" && !onMap(p.p, NEAR)) return { view: "daftar" };
    if (p.view === "daftar" && p.category !== SAVED && !categories.some((c) => c.id === p.category)) return { ...p, category: undefined };
    return p;
  }, [href, find, onMap, categories]);

  const campusOf = (s?: Spot) => (typeof s !== "object" ? undefined : "id" in s ? find(s.id)!.campus : campusAt(s.p[0]));
  const campus: CampusId =
    (page.view === "tempat" ? campusOf(page) : page.view === "titik" ? campusOf(page) : page.view === "rute" ? (campusOf(page.to) ?? campusOf(page.from) ?? page.campus) : page.campus) ?? "bukit-indah";
  const site = siteOf(campus);

  const listScroll = useRef([0, 0]);
  const go = (next: Page, replace = false) => {
    if (page.view === "daftar") listScroll.current = [panel.current!.scrollTop, window.scrollY];
    visit(next, replace);
  };

  const pick = (id: string) => {
    if (page.view === "rute" && page.from && !page.to) return go({ ...page, to: { id } }, true);
    if (page.view === "rute" && page.to && !page.from) return go({ ...page, from: { id } }, true);
    setRecent([id, ...recent.filter((r) => r !== id)].slice(0, 5));
    go({ view: "tempat", id });
  };
  const open = (s: Spot) => {
    if (typeof s === "object") {
      if ("id" in s) pick(s.id);
      else go({ view: "titik", p: s.p });
    }
  };
  const back = () => go({ view: "daftar", campus });

  // Kamera dan gulir panel menyusul setiap perpindahan. Saat halaman baru dibuka, langsung di tempatnya tanpa animasi.
  const opened = useRef(false);
  const aim = useRef<Pt | null>(null); // "Lokasi saya" berada di kampus lain: tujuan kamera setelah petanya berganti
  useEffect(() => {
    const first = !opened.current;
    const instant = engine.setBox(site.bounds) || first;
    opened.current = true;
    if (aim.current) engine.focus(aim.current, true);
    aim.current = null;
    const list = page.view === "daftar";
    if (page.view === "tempat") engine.focus(find(page.id)!.at, instant);
    if (page.view === "titik") engine.focus(page.p, instant);
    if (page.view === "daftar" && page.category) {
      const pts = places.filter((p) => p.campus === campus && p.category === page.category).map((p) => p.at);
      if (pts.length) engine.fit(pts, instant);
    }
    if (first && list) return;
    const [inner, outer] = list && !page.category ? listScroll.current : [0, 0];
    panel.current!.scrollTop = inner;
    window.scrollTo({ top: outer, behavior: "instant" });
    if (!first && !list) panel.current!.querySelector<HTMLElement>("[data-focus]")?.focus({ preventScroll: true });
  }, [page, campus, site, engine, find, places]);

  /* ---- Lokasi perangkat: hanya dibaca di browser ini, tidak dikirim ke mana pun ---- */

  const seek = useRef(false); // tombol "Lokasi saya" baru ditekan: arahkan kamera begitu posisinya didapat
  const distanceTo = useCallback((p: Pt) => (onMap(p, NEAR) ? 0 : Math.min(...sites.map((s) => span(p, s.origin)))), [onMap, sites]); // m ke kampus terdekat; 0 = di dalam peta
  const show = useCallback(
    (p: Pt) => {
      if (distanceTo(p)) setNotice(`Anda berada ${meters(distanceTo(p))} dari kampus, di luar peta ini`);
      else if (engine.box === siteOf(campusAt(p[0])).bounds) engine.focus(p);
      else {
        aim.current = p;
        visit({ view: "daftar", campus: campusAt(p[0]) });
      }
    },
    [distanceTo, engine, siteOf],
  );
  const locate = useCallback(() => {
    if (watch.current !== null) return;
    const fail = () => {
      if (watch.current !== null) navigator.geolocation?.clearWatch(watch.current);
      watch.current = null;
      setLocating("denied");
      setNotice("Lokasi tidak bisa dibaca. Izinkan akses lokasi di browser, lalu coba lagi");
    };
    // Tidak ada di halaman http biasa (mis. dibuka lewat alamat IP jaringan lokal).
    if (!navigator.geolocation) return void setTimeout(fail);
    watch.current = navigator.geolocation.watchPosition(
      ({ coords }) => {
        const p = fromLatLng(coords.latitude, coords.longitude);
        setMe({ p, accuracy: coords.accuracy });
        setLocating("on");
        if (seek.current) show(p);
        seek.current = false;
      },
      fail,
      { enableHighAccuracy: true, maximumAge: 5000, timeout: 20000 },
    );
  }, [show]);
  useEffect(
    () => () => {
      if (watch.current !== null) navigator.geolocation.clearWatch(watch.current);
      watch.current = null;
    },
    [],
  );
  const away = me ? distanceTo(me.p) : 0;
  const showMe = () => {
    if (me) return show(me.p);
    seek.current = true;
    locate();
  };

  /* ---- Rute ---- */

  const needsNav = page.view === "rute" || page.view === "titik";
  useEffect(() => {
    if (needsNav && !nav) import("@/lib/route").then((m) => setNav(m));
  }, [needsNav, nav]);
  const usesMe = page.view === "rute" && (page.from === "saya" || page.to === "saya");
  useEffect(() => {
    if (usesMe) locate();
  }, [usesMe, locate]);

  const spotAt = (s: Spot | undefined, door: boolean): Pt | null => {
    if (!s) return null;
    if (s === "saya") return me && !away ? me.p : null;
    return "id" in s ? find(s.id)![door ? "door" : "at"] : s.p;
  };
  const near = (p: Pt) => {
    const street = nav?.streetNear(p);
    return street ? `Dekat ${street}` : "Titik di peta";
  };
  const spotName = (s?: Spot) => (!s ? "" : s === "saya" ? "Lokasi saya" : "id" in s ? find(s.id)!.name : near(s.p));
  const [from, to] = page.view === "rute" ? [page.from, page.to] : [];
  const [start, end] = [spotAt(from, true), spotAt(to, true)];
  const route = nav && start && end ? nav.findRoute(start, end) : null;
  const ready = route !== null;
  const [fromAt, toAt] = [spotAt(from, false), spotAt(to, false)]; // gedungnya sendiri, bukan titik di jalan
  const extent = useRef<Pt[]>([]);
  useEffect(() => {
    extent.current = [...(route?.pts ?? []), ...(fromAt ? [fromAt] : []), ...(toAt ? [toAt] : [])];
  });
  useEffect(() => {
    if (ready) engine.fit(extent.current); // sekali per rute, bukan setiap posisi GPS berubah
  }, [ready, href, engine]);

  const apart = start && end && campusAt(start[0]) !== campusAt(end[0]);
  const note = apart
    ? "Kedua titik ini ada di kampus yang berbeda, jadi rutenya lewat jalan umum di luar peta ini"
    : away
      ? `Anda berada ${meters(away)} dari kampus, jadi rutenya di luar peta ini`
      : usesMe && !me
        ? locating === "denied"
          ? "Lokasi tidak bisa dibaca. Izinkan akses lokasi di browser, atau pilih titik lain"
          : "Menunggu lokasi perangkat"
        : from || to
          ? `Pilih ${from ? "tujuan" : "titik awal"} di atas, atau klik gedung di peta`
          : "Pilih titik awal dan tujuan";

  /* ---- Alat ---- */

  useEffect(() => {
    if (!notice) return;
    const timer = setTimeout(() => setNotice(""), 6000);
    return () => clearTimeout(timer);
  }, [notice]);

  const copy = async (text: string, done: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setNotice(done);
    } catch {
      setNotice("Browser ini tidak mengizinkan penyalinan");
    }
  };
  const share = async (title: string) => {
    const url = window.location.href;
    if (!navigator.share || !window.matchMedia("(pointer: coarse)").matches) return copy(url, "Tautan disalin");
    await navigator.share({ title, url }).catch(() => {}); // dibatalkan pengunjung
  };
  const tourAt = (p: Pt) => `/tour/?titik=${latLngText(p)}`;
  const length = ruler.slice(1).reduce((s, p, i) => s + span(p, ruler[i]), 0);
  const measure = (pts: Pt[]) => {
    setTool("ukur");
    setRuler(pts);
  };
  const stop = () => {
    setTool("");
    setRuler([]);
  };
  useEffect(() => {
    if (!tool) return;
    const key = (e: KeyboardEvent) => e.key === "Escape" && stop();
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, [tool]);

  const menu: MenuItem[] = [
    { label: "Salin koordinat", run: (p) => copy(latLngText(p), "Koordinat disalin") },
    { label: "Rute dari sini", run: (p) => go({ view: "rute", from: { p }, to: page.view === "rute" ? page.to : undefined }) },
    { label: "Rute ke sini", run: (p) => go({ view: "rute", from: page.view === "rute" ? page.from : undefined, to: { p } }) },
    { label: "Ada apa di sini?", run: (p) => go({ view: "titik", p }) },
    { label: "Ukur jarak", run: (p) => measure([p]) },
    { label: "Masuk tur 3D di sini", run: (p) => router.push(tourAt(p)) },
  ];

  /* ---- Tampilan ---- */

  const category = page.view === "daftar" ? page.category : undefined;
  const shown = (p: Place) => !category || (category === SAVED ? saved.includes(p.id) : p.category === category);
  const here = places.filter((p) => p.campus === campus);
  const selected = page.view === "tempat" ? [page.id] : [from, to].flatMap((s) => (s && s !== "saya" && "id" in s ? [s.id] : []));
  // Kampus yang tidak sedang dibuka tetap ada di halaman, untuk mesin pencari dan browser tanpa JavaScript.
  const groups = sites.flatMap((s) =>
    categories
      .map((c) => ({ ...c, campus: s.id, items: places.filter((p) => p.campus === s.id && p.category === c.id && shown(p)) }))
      .filter((g) => g.items.length),
  );
  const chips = [...categories.filter((c) => here.some((p) => p.category === c.id)), { id: SAVED, label: "Tersimpan" }];

  return (
    <section
      ref={root}
      aria-label="Peta dan daftar lokasi"
      className="flex flex-col bg-surface [--bar:65px] [--cover:42dvh] [--full:calc(100dvh-var(--bar))] lg:h-(--full) lg:flex-row lg:[--cover:0px] [&:fullscreen]:overflow-y-auto [&:fullscreen]:[--bar:0px]"
    >
      {/* Di HP panel ini lembar yang bergulir di atas peta; di layar lebar menjadi kolom kiri. */}
      <div
        ref={panel}
        className="relative z-10 order-2 -mt-(--cover) min-h-(--cover) rounded-t-2xl border-t border-line bg-card shadow-lg lg:order-1 lg:mt-0 lg:w-96 lg:shrink-0 lg:overflow-y-auto lg:rounded-none lg:border-t-0 lg:border-r lg:shadow-none"
      >
        <h1 className={page.view === "daftar" ? "px-4 pt-4 font-display text-2xl" : "sr-only"}>Peta & fasilitas</h1>

        {/* Daftar tetap ada di halaman saat kartu dibuka, jadi posisi gulirnya bisa dikembalikan. */}
        <div hidden={page.view !== "daftar"}>
          <div role="group" aria-label="Pilih kampus" className="mx-4 mt-3 grid grid-cols-2 gap-1 rounded-lg border border-line p-1 noscript:hidden">
            {sites.map((s) => (
              <button
                key={s.id}
                type="button"
                aria-pressed={campus === s.id}
                onClick={() => go({ view: "daftar", campus: s.id })}
                className="h-11 rounded-md text-sm font-medium transition-colors hover:bg-surface aria-pressed:bg-accent aria-pressed:text-accent-ink"
              >
                {s.short}
              </button>
            ))}
          </div>
          <div className="sticky top-(--bar) z-20 bg-card px-4 pt-3 pb-3 noscript:hidden lg:top-0">
            <div className="flex gap-2">
              <Search label="Cari di peta" placeholder="Cari gedung, prodi, atau jalan" campus={campus} places={places} streets={streets} recent={recent} onPick={open} />
              <button type="button" onClick={() => go({ view: "rute", campus })} aria-label="Rute" title="Rute" className={`${button} w-11 shrink-0 px-0!`}>
                <Icon name="route" className="size-5" />
              </button>
            </div>
          </div>
          <div role="group" aria-label="Saring kategori" className="flex gap-2 overflow-x-auto border-b border-line px-4 pb-4 noscript:hidden lg:flex-wrap">
            {chips.map((c) => (
              <button
                key={c.id}
                type="button"
                aria-pressed={category === c.id}
                onClick={() => go({ view: "daftar", campus, category: category === c.id ? undefined : c.id })}
                className="min-h-9 shrink-0 rounded-lg border border-line px-3 text-sm transition-colors hover:border-ink aria-pressed:border-accent aria-pressed:bg-accent aria-pressed:text-accent-ink pointer-coarse:min-h-11"
              >
                {c.label}
              </button>
            ))}
          </div>
          {category === SAVED && !groups.length && <p className="p-4 text-sm text-muted">Belum ada tempat tersimpan. Buka satu tempat, lalu pilih Simpan</p>}
          {groups.map((g) => (
            <section
              key={`${g.campus} ${g.id}`}
              aria-labelledby={`kategori-${g.id}-${g.campus}`}
              className={`border-b border-line py-3 ${g.campus === campus || category === SAVED ? "" : "hidden noscript:block"}`}
            >
              <h2 id={`kategori-${g.id}-${g.campus}`} className="flex items-baseline justify-between px-4 text-sm font-medium text-muted">
                <span>
                  {g.label}
                  {g.campus !== campus && ` · ${siteOf(g.campus).name}`}
                </span>
                <span className="font-normal">{g.items.length} lokasi</span>
              </h2>
              <ul className="mt-1">
                {g.items.map((p) => (
                  <li key={p.id} id={p.id}>
                    <a
                      href={`#${p.id}`}
                      onClick={(e) => {
                        e.preventDefault();
                        pick(p.id);
                      }}
                      className="flex gap-3 px-4 py-3 transition-colors hover:bg-surface focus-visible:-outline-offset-2"
                    >
                      {p.badge}
                      <span className="min-w-0 flex-1">
                        <span className="block text-sm font-medium">{p.name}</span>
                        <span className="line-clamp-2 text-sm text-muted noscript:line-clamp-none">{p.description}</span>
                      </span>
                      {me && !away && <span className="shrink-0 text-sm text-muted tabular-nums">{meters(span(me.p, p.at))}</span>}
                    </a>
                    <div className="hidden px-4 pb-4 pl-14 noscript:block">
                      <PlaceFacts place={p} />
                    </div>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>

        {page.view === "tempat" && (
          <>
            <BackBar onBack={back}>
              <Search key={page.id} label="Cari di peta" placeholder="Cari gedung, prodi, atau jalan" value={find(page.id)!.name} campus={campus} places={places} streets={streets} recent={recent} onPick={open} />
            </BackBar>
            <PlaceCard
              key={page.id}
              place={find(page.id)!}
              places={places}
              saved={saved.includes(page.id)}
              onSave={() => setSaved(saved.includes(page.id) ? saved.filter((s) => s !== page.id) : [...saved, page.id])}
              onRoute={() => go({ view: "rute", to: { id: page.id } })}
              onShare={() => share(find(page.id)!.name)}
              onCopy={(t) => copy(t, "Koordinat disalin")}
              onSelect={pick}
            />
          </>
        )}

        {page.view === "titik" && (
          <>
            <BackBar onBack={back}>
              <h2 tabIndex={-1} data-focus="" className="font-display text-lg outline-none">
                {near(page.p)}
              </h2>
            </BackBar>
            <div className="px-4 pb-4">
              <PointActions at={page.p} tour={tourAt(page.p)} onRoute={() => go({ view: "rute", to: { p: page.p } })} onShare={() => share(near(page.p))} />
              <Coordinates at={page.p} onCopy={(t) => copy(t, "Koordinat disalin")} />
            </div>
          </>
        )}

        {page.view === "rute" && (
          <>
            <BackBar onBack={back}>
              <h2 tabIndex={-1} className="font-display text-lg outline-none">
                Rute
              </h2>
            </BackBar>
            <Directions
              from={from}
              to={to}
              names={{ from: spotName(from), to: spotName(to) }}
              campus={campus}
              places={places}
              streets={streets}
              recent={recent}
              mode={mode}
              onMode={setMode}
              onChange={(a, b) => go({ view: "rute", from: a, to: b, campus }, true)}
              route={route}
              note={note}
              end={end}
              onStep={(p) => engine.focus(p)}
              onShare={() => share(`Rute ke ${spotName(to)}`)}
            />
            {(away > 0 || apart) && (
              <a href={apart ? googleRoute(end, start) : googleRoute(site.origin)} target="_blank" rel="noreferrer" className={`${button} mx-4 mb-4`}>
                <Icon name="external" />
                {apart ? "Lihat rutenya di Google Maps" : "Rute ke kampus di Google Maps"}
              </a>
            )}
          </>
        )}
      </div>

      <div className="sticky top-(--bar) order-1 h-(--full) overflow-clip bg-map-ground lg:relative lg:top-0 lg:order-2 lg:h-auto lg:flex-1">
        <Stage
          engine={engine}
          campus={campus}
          bounds={site.bounds}
          places={here}
          visible={shown}
          selected={selected}
          tool={tool !== ""}
          menu={menu}
          coords={(p) => latLngText(p).replace(",", ", ")}
          locating={locating === "on"}
          onPick={pick}
          onTool={(p) => (tool === "tur" ? router.push(tourAt(p)) : setRuler([...ruler, p]))}
          onLocate={showMe}
          onPegman={() => {
            setRuler([]);
            setTool(tool === "tur" ? "" : "tur");
          }}
          onFullscreen={() => (document.fullscreenElement ? document.exitFullscreen() : root.current!.requestFullscreen())}
          onNotice={setNotice}
          lines={
            <>
              {route && (
                <>
                  {fromAt && <path data-pts={JSON.stringify([fromAt, route.pts[0]])} strokeWidth={4} strokeDasharray="0.1 8" className="stroke-accent" />}
                  {toAt && <path data-pts={JSON.stringify([route.pts.at(-1), toAt])} strokeWidth={4} strokeDasharray="0.1 8" className="stroke-accent" />}
                  <path data-pts={JSON.stringify(route.pts)} strokeWidth={9} className="stroke-card" />
                  <path data-pts={JSON.stringify(route.pts)} strokeWidth={5} className="stroke-accent" />
                </>
              )}
              {ruler.length > 1 && <path data-pts={JSON.stringify(ruler)} strokeWidth={2.5} strokeDasharray="6 6" className="stroke-ink" />}
            </>
          }
          marks={
            <>
              {me && !away && (
                <Mark at={me.p} radius={me.accuracy}>
                  <span className="absolute size-[calc(var(--r)*2)] -translate-1/2 rounded-full bg-sky-600/15" />
                  <span className="absolute size-4 -translate-1/2 rounded-full border-2 border-card bg-sky-600 shadow-sm" />
                </Mark>
              )}
              {[start && typeof from === "object" && "p" in from ? from.p : null, end && typeof to === "object" && "p" in to ? to.p : null, page.view === "titik" ? page.p : null].map(
                (p, i) =>
                  p && (
                    <Mark key={i} at={p} top>
                      <svg viewBox="0 0 24 24" aria-hidden="true" className="absolute bottom-[-3px] left-0 size-9 -translate-x-1/2">
                        <path d="M12 22s-7.500-6.700-7.500-12.300a7.500 7.500 0 0 1 15 0C19.500 15.300 12 22 12 22Z" strokeWidth={1.5} className="fill-accent stroke-card" />
                        <circle cx={12} cy={9.7} r={2.8} className="fill-card" />
                      </svg>
                    </Mark>
                  ),
              )}
              {ruler.map((p, i) => (
                <Mark key={`ukur-${i}`} at={p}>
                  <span className="absolute size-3 -translate-1/2 rounded-full border-2 border-ink bg-card" />
                </Mark>
              ))}
            </>
          }
        >
          {sites.map((s) => (
            <div key={s.id} hidden={s.id !== campus} className="size-full">
              {s.map}
            </div>
          ))}
        </Stage>

        {tool && (
          <div role="status" className="absolute top-20 left-1/2 flex w-max max-w-[calc(100%-1.5rem)] -translate-x-1/2 items-center gap-2 rounded-lg border border-line bg-card py-1 pr-1 pl-3 text-sm shadow-sm lg:top-3">
            <Icon name={tool === "ukur" ? "ruler" : "person"} />
            {tool === "tur" ? (
              "Klik titik tempat Anda ingin berdiri"
            ) : ruler.length > 1 ? (
              <span className="font-medium tabular-nums">{meters(length)}</span>
            ) : (
              "Klik titik berikutnya"
            )}
            {ruler.length > 1 && (
              <button type="button" onClick={() => setRuler(ruler.slice(0, -1))} className="h-11 rounded-md px-3 font-medium transition-colors hover:bg-surface">
                Hapus titik
              </button>
            )}
            <button type="button" onClick={stop} className="h-11 rounded-md px-3 font-medium text-accent transition-colors hover:bg-surface">
              {tool === "ukur" ? "Selesai" : "Batal"}
            </button>
          </div>
        )}
        <p
          role="status"
          className={`pointer-events-none absolute bottom-[calc(var(--cover)+0.75rem)] left-1/2 w-max max-w-[calc(100%-9rem)] -translate-x-1/2 rounded-lg bg-ink px-3 py-2 text-sm text-surface transition-opacity duration-150 ${notice ? "" : "opacity-0"}`}
        >
          {notice}
        </p>
      </div>
    </section>
  );
}
