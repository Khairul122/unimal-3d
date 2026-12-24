// Lambang Unimal, dipotong dari logo di unimal.ac.id (images/Logo-Unimal-BLU.png). Nama kampus ditulis di sebelahnya
// sebagai teks, jadi gambarnya dekoratif.
export default function Logo({ className = "h-10" }: { className?: string }) {
  // eslint-disable-next-line @next/next/no-img-element -- static export
  return <img src="/images/lambang-unimal.png" alt="" width={104} height={124} className={`w-auto ${className}`} />;
}
