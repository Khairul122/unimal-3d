import type { Metadata } from "next";
import { Poppins } from "next/font/google";
import { Analytics } from "@vercel/analytics/next";
import Header from "@/components/Header";
import { Motion } from "@/components/Motion";
import { campus } from "@/data/campus";
import "./globals.css";

// Poppins: font judul dan isi di situs resmi unimal.ac.id. Bukan font variabel, jadi bobot harus disebut.
const poppins = Poppins({ variable: "--font-poppins", subsets: ["latin"], weight: ["400", "500", "600"] });

export const metadata: Metadata = {
  title: {
    default: "Tur kampus 3D Universitas Malikussaleh",
    template: "%s · Tur kampus Unimal",
  },
  description: "Jelajahi kampus Universitas Malikussaleh secara 3D dari browser: gedung, fasilitas, dan program studi.",
};

// Header ada di semua halaman. Footer hanya di halaman konten (app/(site)/layout.tsx);
// halaman tur memakai sisa layar sepenuhnya.
export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    // Ekstensi browser (mis. perekam layar) menambah atribut ke <html> sebelum React hidrasi. suppressHydrationWarning
    // hanya mengabaikan atribut elemen ini sendiri, bukan anak-anaknya, jadi mismatch sungguhan tetap terlihat.
    <html lang="id" className={`${poppins.variable} antialiased`} suppressHydrationWarning>
      <body className="flex min-h-dvh flex-col font-sans">
        <Motion>
          <Header pmbUrl={campus.pmbUrl} />
          {children}
        </Motion>
        <Analytics />
      </body>
    </html>
  );
}
