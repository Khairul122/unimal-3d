import type { ReactNode } from "react";
import { PageEnter } from "@/components/Motion";

// Template dipasang ulang di setiap navigasi antarhalaman situs, jadi animasi masuk halaman berjalan di sini
// (layout tetap terpasang, sehingga animasinya tidak akan pernah terpicu di sana).
export default function SiteTemplate({ children }: { children: ReactNode }) {
  return <PageEnter>{children}</PageEnter>;
}
