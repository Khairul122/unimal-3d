import { campus, centroid, locationNumber, sites, type Category, type Pt, type Site } from "@/data/campus";

// Nama kelas ditulis utuh supaya terdeteksi Tailwind.
const categoryFill: Record<Category, string> = {
  gerbang: "fill-accent",
  akademik: "fill-map-akademik",
  layanan: "fill-map-layanan",
  ibadah: "fill-map-ibadah",
  fasilitas: "fill-map-fasilitas",
  olahraga: "fill-map-olahraga",
};

export const categoryBg: Record<Category, string> = {
  gerbang: "bg-accent text-accent-ink",
  akademik: "bg-map-akademik",
  layanan: "bg-map-layanan",
  ibadah: "bg-map-ibadah",
  fasilitas: "bg-map-fasilitas",
  olahraga: "bg-map-olahraga",
};

const areaFill: Record<string, string> = {
  pitch: "fill-map-olahraga",
  grass: "fill-map-olahraga/50",
  pool: "fill-sky-300",
  parking: "fill-map-road",
};

const points = (pts: Pt[]) => pts.map((p) => p.join(",")).join(" ");
const path = (pts: Pt[]) => `M${points(pts)}Z`;

/**
 * Denah satu kampus tampak atas, digambar dari data OSM. Tiap lokasi adalah tautan ke /peta/#id,
 * jadi berfungsi tanpa JavaScript. Di tur 3D, klik dicegat lewat atribut data-id.
 */
export default function Map2D({
  site = sites["bukit-indah"],
  highlight,
  className,
  numbers = true,
}: {
  site?: Site;
  highlight?: string | null;
  className?: string;
  numbers?: boolean; // matikan untuk minimap yang terlalu kecil untuk dibaca
}) {
  const { bounds: b, locations, roads, scenery, sceneryAreas } = site;
  return (
    <svg
      viewBox={`${b.minX} ${b.minZ} ${b.maxX - b.minX} ${b.maxZ - b.minZ}`}
      role="group"
      aria-label={`Denah ${campus.name} ${site.name}`}
      className={className}
    >
      <rect x={b.minX} y={b.minZ} width={b.maxX - b.minX} height={b.maxZ - b.minZ} className="fill-map-ground" />
      {sceneryAreas.map((a) => (
        <polygon key={a.id} points={points(a.pts)} className={areaFill[a.kind]} />
      ))}
      <g fill="none" strokeLinecap="round" strokeLinejoin="round" className="stroke-map-road">
        {roads.map((r, i) => (
          <polyline key={i} points={points(r.pts)} strokeWidth={r.width} />
        ))}
      </g>
      <path d={scenery.map((s) => path(s.pts)).join("")} className="fill-map-stroke/35" />

      {locations.map((l) => {
        const blocks = l.blocks ?? [];
        const [cx, cz] = blocks.length ? centroid(blocks.flatMap((x) => x.pts)) : [l.view.x, l.view.z];
        const active = l.id === highlight;
        return (
          <a key={l.id} href={`/peta/#${l.id}`} data-id={l.id} aria-label={`${locationNumber(l.id)}. ${l.name}`}>
            {blocks.map((x, i) => (
              <path
                key={i}
                d={path(x.pts)}
                strokeWidth={active ? 4 : 1.2}
                strokeDasharray={x.h === 0 ? "5 3" : undefined}
                className={`${categoryFill[l.category]} ${active ? "stroke-accent" : "stroke-map-stroke"} transition-opacity hover:opacity-80`}
              />
            ))}
            {numbers && (
              <g data-number="">
                <circle cx={cx} cy={cz} r={13} strokeWidth={1.2} className={active ? "fill-accent stroke-accent" : "fill-card stroke-map-stroke"} />
                <text x={cx} y={cz} dy="0.35em" textAnchor="middle" fontSize={14} fontWeight={600} className={active ? "fill-accent-ink" : "fill-ink"}>
                  {locationNumber(l.id)}
                </text>
              </g>
            )}
            {!numbers && blocks.length === 0 && <circle cx={cx} cy={cz} r={5} className={categoryFill[l.category]} />}
          </a>
        );
      })}

      {/* Penunjuk arah utara */}
      <g aria-hidden="true" transform={`translate(${b.maxX - 30} ${b.minZ + 34}) scale(2)`} className="fill-ink">
        <path d="M0 -10 L5 4 L0 1 L-5 4 Z" />
        <text y={15} textAnchor="middle" fontSize={8} fontWeight={600}>
          U
        </text>
      </g>
    </svg>
  );
}
