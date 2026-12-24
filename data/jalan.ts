// Jaringan jalan kedua kampus: jalan OSM ditambah akses yang belum ada di OSM (diukur dari citra satelit Google, 2026).
// Terpisah dari campus.ts supaya pencari rute (lib/route.ts) tidak ikut mengunduh keterangan semua lokasi.
import type { CampusId } from "./kampus.ts";
import { osmRoads, type OsmRoad, type Pt } from "./osm.ts";
import { osmRoads as osmRoadsReuleut } from "./osm-reuleut.ts";

const akses: OsmRoad[] = [
  // Rektorat dan auditorium: jalan keliling, jalan muka, dan dua jalan masuk dari Jl. Tgk. Abdul Wahab Dahlawy
  { width: 6, pts: [[-8722.8, -3110], [-8727.4, -3089.1], [-8740.8, -3051.9], [-8755.1, -3013.3], [-8754.2, -3004.4], [-8745.2, -2995.4], [-8727.4, -2986.5], [-8641.2, -2958.3], [-8544.5, -2925.6]] },
  { width: 6, pts: [[-8727.4, -3089.1], [-8712.5, -3089.1], [-8656, -3073.3], [-8593.6, -3051.9], [-8512.7, -3020.1]] },
  { width: 6, pts: [[-8586.4, -3096], [-8593.6, -3051.9]] },
  { width: 6, pts: [[-8497, -3055], [-8512.7, -3020.1], [-8535.6, -2950.8], [-8544.5, -2925.6]] },
  // Jalan di selatan parkir selatan, dan penghubungnya di barat
  { width: 6, pts: [[-8732.1, -2948.3], [-8721.5, -2945.3], [-8702.8, -2939.8], [-8651.1, -2922.4], [-8565.8, -2893.8], [-8558.4, -2893.9], [-8553.8, -2898.1], [-8544.5, -2925.6]] },
  { width: 4, pts: [[-8725.4, -2985.7], [-8728.9, -2975.3], [-8733.2, -2962], [-8734.6, -2953.5], [-8732.1, -2948.3]] },
  // Masjid: jalan setapak dari jalan utama dan jalan dari arah rektorat
  { width: 5, pts: [[-8875.8, -3083.7], [-8876.4, -3069]] },
  { width: 6, pts: [[-8754.2, -3004.4], [-8765.8, -3006.4], [-8838.9, -3027.2]] },
  // Gedung baru Psikologi
  { width: 4, pts: [[-8374.4, -3024.9], [-8380.9, -3015.4], [-8401.7, -3010.9], [-8405.6, -2998.1]] },
];

/** Sambungkan ujung tiap jalan tambahan ke jalan terdekat: titik temunya disisipkan ke ruas itu, jadi keduanya berbagi simpul. */
function join(base: OsmRoad[], extra: OsmRoad[], reach = 12): OsmRoad[] {
  const out = base.map((r) => ({ ...r, pts: [...r.pts] }));
  for (const road of extra) {
    const pts = [...road.pts];
    for (const last of [false, true]) {
      const end = last ? pts.length - 1 : 0;
      const [x, z] = pts[end];
      let best = { d: reach, r: out[0], i: 0, p: pts[end] };
      for (const r of out)
        for (let i = 1; i < r.pts.length; i++) {
          const [[ax, az], [bx, bz]] = [r.pts[i - 1], r.pts[i]];
          const t = Math.max(0, Math.min(1, ((x - ax) * (bx - ax) + (z - az) * (bz - az)) / ((bx - ax) ** 2 + (bz - az) ** 2 || 1)));
          const p: Pt = [Math.round((ax + t * (bx - ax)) * 10) / 10, Math.round((az + t * (bz - az)) * 10) / 10];
          const d = Math.hypot(p[0] - x, p[1] - z);
          if (d < best.d) best = { d, r, i, p };
        }
      if (best.d === reach) continue; // ujung buntu, mis. halaman gedung
      const same = (q: Pt) => q.join() === best.p.join();
      if (!same(best.r.pts[best.i - 1]) && !same(best.r.pts[best.i])) best.r.pts.splice(best.i, 0, best.p);
      if (best.d < 1) pts[end] = best.p;
      else pts.splice(last ? pts.length : 0, 0, best.p);
    }
    out.push({ ...road, pts });
  }
  return out;
}

export const roads: Record<CampusId, OsmRoad[]> = { "bukit-indah": osmRoads, reuleut: join(osmRoadsReuleut, akses) };
