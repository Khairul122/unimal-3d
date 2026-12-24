"use client";

import type { ComponentProps, ReactNode } from "react";
import Link from "next/link";
import * as m from "motion/react-m";
import Icon from "../Icon";

const MLink = m.create(Link);

// Tiap nada: kelas dasar, lapisan yang menyapu dari kiri saat ditunjuk, dan warna teks sebelum dan sesudahnya.
const tones = {
  gold: ["bg-gold", "bg-white", "--color-gold-ink", "--color-gold-ink"],
  glass: ["border border-white/50", "bg-white", "--color-white", "--color-ink"],
  navy: ["bg-brand", "bg-accent", "--color-white", "--color-white"],
  line: ["border border-ink/25", "bg-brand", "--color-ink", "--color-white"],
} as const;

/** Tombol beranda dan header. */
export default function Action({
  href,
  tone,
  icon = "arrow",
  className = "",
  children,
}: {
  href: string;
  tone: keyof typeof tones;
  icon?: ComponentProps<typeof Icon>["name"];
  className?: string;
  children: ReactNode;
}) {
  const [base, fill, ink, inkHover] = tones[tone];
  const Tag = href.startsWith("/") ? MLink : m.a;
  const arrow = icon === "arrow";
  const glyph = (
    <m.span className="relative" variants={arrow ? { rest: { x: 0 }, hover: { x: 5 } } : undefined}>
      <Icon name={icon} className={arrow ? "size-4" : "size-[18px]"} />
    </m.span>
  );
  return (
    <Tag
      href={href}
      initial="rest"
      animate="rest"
      whileHover="hover"
      whileTap={{ scale: 0.97 }}
      variants={{ rest: { color: `var(${ink})` }, hover: { color: `var(${inkHover})` } }}
      transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
      className={`relative inline-flex min-h-13 items-center justify-center gap-2.5 overflow-hidden rounded-lg px-6 font-medium whitespace-nowrap ${base} ${className}`}
    >
      <m.span aria-hidden="true" className={`absolute -inset-px origin-left ${fill}`} variants={{ rest: { scaleX: 0 }, hover: { scaleX: 1 } }} />
      {!arrow && glyph}
      <span className="relative">{children}</span>
      {arrow && glyph}
    </Tag>
  );
}
