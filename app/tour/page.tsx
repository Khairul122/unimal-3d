import type { Metadata } from "next";
import TourLoader from "@/components/tour/TourLoader";

export const metadata: Metadata = {
  title: "Tur kampus",
  description: "Berjalan keliling kampus Universitas Malikussaleh secara 3D dan lihat info tiap gedung.",
};

export default function TourPage() {
  return (
    <main className="relative flex-1">
      <h1 className="sr-only">Tur kampus 3D</h1>
      <TourLoader />
    </main>
  );
}
