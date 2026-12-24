// Ukuran dan kelas yang dipakai bersama oleh bagian-bagian halaman.
export const wrap = "mx-auto w-full max-w-6xl px-4";
export const h1 = "font-display text-[clamp(2.125rem,1.25rem+3.2vw,4.5rem)] leading-[1.06] tracking-[-0.035em]";
export const h2 = "font-display text-[clamp(2rem,1.3rem+2.7vw,3.75rem)] leading-[1.08] tracking-[-0.03em]";
export const stretch = "after:absolute after:inset-0"; // seluruh kartu bisa diklik lewat satu tautan

export const tanggal = (iso: string) => new Intl.DateTimeFormat("id-ID", { timeZone: "UTC", dateStyle: "long" }).format(new Date(iso));
export const angka = (n: number) => n.toLocaleString("id-ID");
export const telepon = (nomor: string) => `tel:${nomor.replace(/\s/g, "")}`;
