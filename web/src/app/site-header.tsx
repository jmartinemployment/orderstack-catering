"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

const links = [
  { href: "/order", label: "Order now" },
  { href: "/quote", label: "Request a quote" },
  { href: "/dashboard", label: "Dashboard" },
];

export function SiteHeader() {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!open) return;
    const closeOnEscape = (event: KeyboardEvent): void => {
      if (event.key === "Escape") setOpen(false);
    };
    document.addEventListener("keydown", closeOnEscape);
    const previousBodyOverflow = document.body.style.overflow;
    const previousRootOverflow = document.documentElement.style.overflow;
    document.body.style.overflow = "hidden";
    document.documentElement.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", closeOnEscape);
      document.body.style.overflow = previousBodyOverflow;
      document.documentElement.style.overflow = previousRootOverflow;
    };
  }, [open]);

  return (
    <>
      <header className="sticky top-0 z-[60] h-16 border-b border-black/10 bg-white shadow-sm">
        <div className="container h-full">
          <div className="flex h-full w-full items-center">
            <Link href="/" className="text-sm font-semibold text-black no-underline">
              OrderStack Catering
            </Link>
            <button
              type="button"
              className="ml-auto cursor-pointer rounded border-0 bg-transparent p-2 text-black"
              aria-label={open ? "Close menu" : "Open menu"}
              aria-expanded={open}
              aria-controls="site-menu"
              onClick={() => setOpen((current) => !current)}
            >
              <svg width="24" height="24" fill="currentColor" viewBox="0 0 16 16" aria-hidden="true">
                {open ? (
                  <path d="M4.646 4.646a.5.5 0 0 1 .708 0L8 7.293l2.646-2.647a.5.5 0 0 1 .708.708L8.707 8l2.647 2.646a.5.5 0 0 1-.708.708L8 8.707l-2.646 2.647a.5.5 0 0 1-.708-.708L7.293 8 4.646 5.354a.5.5 0 0 1 0-.708z" />
                ) : (
                  <path
                    fillRule="evenodd"
                    d="M2.5 12a.5.5 0 0 1 .5-.5h10a.5.5 0 0 1 0 1H3a.5.5 0 0 1-.5-.5zm0-4a.5.5 0 0 1 .5-.5h10a.5.5 0 0 1 0 1H3a.5.5 0 0 1-.5-.5zm0-4a.5.5 0 0 1 .5-.5h10a.5.5 0 0 1 0 1H3a.5.5 0 0 1-.5-.5z"
                  />
                )}
              </svg>
            </button>
          </div>
        </div>
      </header>
      <nav
        id="site-menu"
        aria-label="Site menu"
        hidden={!open}
        className="fixed inset-x-0 top-16 z-[60] border-b border-black/10 bg-white shadow-md"
      >
        <ul className="container flex list-none flex-col gap-3 py-4">
          {links.map((link) => (
            <li key={link.href}>
              <Link
                href={link.href}
                className="text-base font-bold text-black no-underline hover:text-[#8C2703]"
                onClick={() => setOpen(false)}
              >
                {link.label}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
      <div
        hidden={!open}
        aria-hidden="true"
        className="fixed inset-x-0 bottom-0 top-16 z-[59] bg-black/30"
        onClick={() => setOpen(false)}
      />
    </>
  );
}
