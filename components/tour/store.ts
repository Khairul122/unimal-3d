import { create } from "zustand";
import { campusAt } from "@/data/kampus";
import { locations, sites, type CampusId, type Location, type Pose } from "@/data/campus";

// Posisi pemain berubah tiap frame, jadi disimpan di objek biasa (bukan state React)
// supaya tidak memicu render ulang 60×/detik. Dibaca oleh Player dan minimap.
export const player = {
  x: 0,
  z: 0,
  yaw: 0,
  pitch: 0,
  target: null as { x: number; z: number } | null, // tujuan klik/tap di tanah
};

type TourState = {
  site: CampusId; // kampus tempat pemain berdiri
  nearId: string | null; // lokasi terdekat dalam campus.nearRadius
  panelId: string | null; // panel info yang terbuka
  fading: boolean;
  status: string; // pesan kiri bawah, diumumkan pembaca layar
};

export const useTour = create<TourState>(() => ({
  site: "bukit-indah",
  nearId: null,
  panelId: null,
  fading: false,
  status: "",
}));

export const locationById = (id: string | null): Location | undefined => locations.find((l) => l.id === id);

const reducedMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

export function setPose(p: Pose) {
  Object.assign(player, { x: p.x, z: p.z, yaw: p.yaw, pitch: 0, target: null });
  useTour.setState({ site: campusAt(p.x) });
}

/** Perpindahan jauh: fade hitam → pindah → fade masuk. Tanpa fade jika reduced motion. */
export function jumpTo(p: Pose, status: string) {
  useTour.setState({ status });
  if (reducedMotion()) return setPose(p);
  useTour.setState({ fading: true });
  setTimeout(() => {
    setPose(p);
    useTour.setState({ fading: false });
  }, 220);
}

export const goToGate = () => jumpTo(locationById(sites[useTour.getState().site].start)!.view, "Kembali ke titik awal.");

export function goToCampus(id: CampusId) {
  closePanel();
  jumpTo(locationById(sites[id].start)!.view, `Pindah ke ${sites[id].name}.`);
}

export const openPanel = (id: string) => useTour.setState({ panelId: id });
export const closePanel = () => useTour.setState({ panelId: null });
