"use client";

import { useEffect, useState, type ReactNode } from "react";
import { Menu, X } from "lucide-react";

/** Mobile slide-over navigation sheet with Escape key and backdrop dismissal. */
export function MobileNavSheet({ title, children }: { title: string; children: ReactNode }) {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open]);

  return (
    <>
      <button
        type="button"
        aria-label="Open navigation menu"
        aria-expanded={open}
        onClick={() => setOpen(true)}
        className="inline-flex h-9 w-9 items-center justify-center rounded-[4px] border border-white/15 text-white hover:bg-white/10 lg:hidden"
      >
        <Menu className="h-5 w-5" aria-hidden />
      </button>
      {open ? (
        <div className="fixed inset-0 z-50 flex lg:hidden" role="dialog" aria-modal="true" aria-label={title}>
          <button
            type="button"
            aria-label="Close navigation menu"
            className="fixed inset-0 bg-black/60"
            onClick={() => setOpen(false)}
          />
          <div className="relative z-10 flex h-full w-72 max-w-[85vw] flex-col gap-5 overflow-y-auto bg-[#0B162A] px-4 py-5 text-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-white/15 pb-3">
              <span className="font-[var(--font-sora)] text-base font-extrabold tracking-tight">{title}</span>
              <button
                type="button"
                aria-label="Close navigation menu"
                onClick={() => setOpen(false)}
                className="inline-flex h-8 w-8 items-center justify-center rounded-[4px] text-white/80 hover:bg-white/10 hover:text-white"
              >
                <X className="h-4 w-4" aria-hidden />
              </button>
            </div>
            <div onClick={() => setOpen(false)} className="flex flex-1 flex-col gap-5">
              {children}
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
}
