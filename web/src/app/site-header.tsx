"use client";

import Link from "next/link";
import { useState } from "react";

const links = [
  { href: "/order", label: "Order now" },
  { href: "/quote", label: "Request a quote" },
  { href: "/dashboard", label: "Dashboard" },
];

export function SiteHeader() {
  const [open, setOpen] = useState(false);

  return (
    <>
      <header className="z-[60] h-16 border-b border-black/10 bg-white shadow-sm">
        <div className="mx-auto flex h-full w-full max-w-5xl items-center px-6">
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
              <path
                fillRule="evenodd"
                d="M2.5 12a.5.5 0 0 1 .5-.5h10a.5.5 0 0 1 0 1H3a.5.5 0 0 1-.5-.5zm0-4a.5.5 0 0 1 .5-.5h10a.5.5 0 0 1 0 1H3a.5.5 0 0 1-.5-.5zm0-4a.5.5 0 0 1 .5-.5h10a.5.5 0 0 1 0 1H3a.5.5 0 0 1-.5-.5z"
              />
            </svg>
          </button>
        </div>
      </header>
      {open ? (
        <nav id="site-menu" aria-label="Site menu" className="border-b border-black/10 bg-white shadow-md">
          <ul className="mx-auto flex w-full max-w-5xl list-none flex-col gap-2 px-6 py-4">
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
      ) : null}
    </>
  );
}
