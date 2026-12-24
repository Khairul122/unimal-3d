import { existsSync } from "node:fs";
import { join } from "node:path";
import type { Metadata } from "next";
import LocationBadge from "@/components/LocationBadge";
import Map2D from "@/components/Map2D";
import MapApp from "@/components/map/MapApp";
import type { MapSite, Place, Street } from "@/components/map/shared";
import { categoryLabel, centroid, locations, prodi, sites, type Category } from "@/data/campus";
import { snap } from "@/lib/route";

export const metadata: Metadata = {
  title: "Peta & fasilitas",
  description: "Peta interaktif kampus Universitas Malikussaleh: cari gedung, lihat rute jalan kaki, keterangan, dan tampilan 3D tiap lokasi.",
};

// Gambar model 3D tiap lokasi di public/images/lokasi/<id>.webp; tidak semua lokasi punya.
const imageOf = (id: string) => (existsSync(join(process.cwd(), "public/images/lokasi", `${id}.webp`)) ? `/images/lokasi/${id}.webp` : undefined);

const places = locations.map((l): Place => {
  const blocks = l.blocks ?? [];
  const solid = blocks.filter((b) => b.h > 0); // tanpa pelataran, supaya pin berdiri di gedungnya
  const pts = (solid.length ? solid : blocks).flatMap((b) => b.pts);
  const at = pts.length ? centroid(pts) : centroid([[l.view.x, l.view.z]]);
  return {
    id: l.id,
    campus: l.campus,
    campusName: sites[l.campus].name,
    name: l.name,
    category: l.category,
    label: categoryLabel[l.category],
    badge: <LocationBadge id={l.id} />,
    description: l.description,
    hours: l.hours,
    access: l.access,
    aliases: l.aliases ?? [],
    prodi: prodi.filter((p) => l.prodi?.includes(p.id)).map((p) => ({ id: p.id, name: p.name })),
    street: snap([l.view.x, l.view.z]).name || "Jalan kampus",
    at,
    door: [l.view.x, l.view.z],
    height: Math.max(0, ...blocks.map((b) => b.h)),
    image: imageOf(l.id),
  };
});

const categories = (Object.keys(categoryLabel) as Category[])
  .filter((c) => locations.some((l) => l.category === c))
  .map((id) => ({ id, label: categoryLabel[id] }));

// Satu titik per nama jalan, di tengah ruasnya yang terpanjang.
const streets = Object.values(sites).flatMap(({ id, name: campusName, roads }) =>
  [...new Set(roads.flatMap((r) => r.name || []))].sort().map((name): Street => {
    const { pts } = roads.filter((r) => r.name === name).sort((a, b) => b.pts.length - a.pts.length)[0];
    return { name, at: pts[pts.length >> 1], campus: id, campusName };
  }),
);

const maps = Object.values(sites).map((s): MapSite => {
  const { id, name, short, bounds, origin } = s;
  return { id, name, short, bounds, origin, map: <Map2D site={s} className="block size-full overflow-visible" /> };
});

export default function PetaPage() {
  return <MapApp sites={maps} places={places} streets={streets} categories={categories} />;
}
