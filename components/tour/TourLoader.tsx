"use client";

import dynamic from "next/dynamic";

// three.js hanya diunduh di halaman tur, dan hanya di browser.
const Tour = dynamic(() => import("./Tour"), {
  ssr: false,
  loading: () => <p className="absolute inset-0 grid place-items-center text-muted">Memuat tur 3D…</p>,
});

export default function TourLoader() {
  return <Tour />;
}
