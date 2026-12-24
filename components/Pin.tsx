import type { ReactNode } from "react";

/** Label pin bernomor: penanda yang sama di video hero, maket, galeri, dan denah beranda. */
export default function Pin({ badge, children, className = "" }: { badge: ReactNode; children?: ReactNode; className?: string }) {
  return (
    <span className={`flex w-max items-center gap-2 rounded-full bg-card p-1 text-sm font-medium whitespace-nowrap text-ink shadow-sm ${className}`}>
      {badge}
      {children && <span className="pr-2">{children}</span>}
    </span>
  );
}
