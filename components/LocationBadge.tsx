import { locationNumber, locations } from "@/data/campus";
import { categoryBg } from "./Map2D";

/** Nomor lokasi, sama dengan nomor dan warna kategori di halaman peta. Nama lokasi selalu ditulis di sebelahnya. */
export default function LocationBadge({ id }: { id: string }) {
  const { category } = locations.find((l) => l.id === id)!;
  return (
    <span aria-hidden="true" className={`grid size-7 shrink-0 place-items-center rounded-full text-sm font-semibold tabular-nums ${categoryBg[category]}`}>
      {locationNumber(id)}
    </span>
  );
}
