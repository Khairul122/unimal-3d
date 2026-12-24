"use client";

import { useState } from "react";
import { AnimatePresence } from "motion/react";
import * as m from "motion/react-m";
import Icon from "../Icon";

/** Menu bagikan bawaan HP; di komputer tautannya disalin. */
export default function Share({ title }: { title: string }) {
  const [note, setNote] = useState("Bagikan");
  const share = async () => {
    const url = window.location.href;
    try {
      if (navigator.share) await navigator.share({ title, url });
      else {
        await navigator.clipboard.writeText(url);
        setNote("Tautan disalin");
      }
    } catch (e) {
      if ((e as Error).name !== "AbortError") setNote("Tautan tidak bisa disalin");
    }
  };
  return (
    <m.button type="button" onClick={share} whileTap={{ scale: 0.97 }} className="inline-flex min-h-13 cursor-pointer items-center justify-center gap-2.5 max-sm:grow rounded-lg border border-ink/25 px-6 font-medium transition-colors hover:border-ink">
      <Icon name="share" className="size-[18px]" />
      <span role="status" className="grid overflow-hidden">
        <AnimatePresence initial={false} mode="popLayout">
          <m.span key={note} initial={{ y: "100%", opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: "-100%", opacity: 0 }} transition={{ duration: 0.4 }}>
            {note}
          </m.span>
        </AnimatePresence>
      </span>
    </m.button>
  );
}
