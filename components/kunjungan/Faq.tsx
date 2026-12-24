"use client";

import { useState, type ReactNode } from "react";
import { Fold, FoldMark } from "../Fold";
import { Rise } from "../home/Motion";

export default function Faq({ items }: { items: { q: string; a: ReactNode }[] }) {
  const [open, setOpen] = useState(0);
  return (
    <ul className="border-t border-ink/25">
      {items.map((x, i) => (
        <Rise as="li" key={x.q} className="border-b border-line">
          <h3>
            <button type="button" aria-expanded={open === i} aria-controls={`tanya-${i}`} onClick={() => setOpen(open === i ? -1 : i)} className="flex min-h-18 w-full cursor-pointer items-center justify-between gap-6 py-4 text-left text-lg font-medium text-pretty focus-visible:-outline-offset-2">
              {x.q}
              <FoldMark open={open === i} />
            </button>
          </h3>
          <Fold open={open === i} id={`tanya-${i}`}>
            <div className="max-w-2xl pb-7 text-pretty text-muted [&_a]:underline [&_a]:underline-offset-4">{x.a}</div>
          </Fold>
        </Rise>
      ))}
    </ul>
  );
}
