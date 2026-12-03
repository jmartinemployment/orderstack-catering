"use client";

import Link from "next/link";
import { Suspense } from "react";
import { usePathname } from "next/navigation";

const groups = [
  {
    label: null,
    links: [
      { href: "/dashboard", label: "Today" },
      { href: "/calendar", label: "Calendar" },
    ],
  },
  {
    label: "Book",
    links: [
      { href: "/jobs", label: "Jobs" },
      { href: "/quotes", label: "Quotes" },
      { href: "/accounts", label: "Accounts" },
    ],
  },
  {
    label: "Service",
    links: [
      { href: "/kitchen", label: "Kitchen" },
      { href: "/drive", label: "Drive" },
    ],
  },
  {
    label: "House",
    links: [
      { href: "/menu", label: "Menu" },
      { href: "/settings", label: "Settings" },
    ],
  },
];

function selected(pathname: string | null, href: string): boolean {
  if (pathname === null) return false;
  if (href === "/dashboard") return pathname === "/dashboard";
  return pathname === href || pathname.startsWith(`${href}/`);
}

function NavLinks({ pathname }: { pathname: string | null }) {
  return (
    <nav className="flex flex-wrap gap-x-4 gap-y-2 text-sm lg:flex-col lg:gap-5" aria-label="Staff">
      {groups.map((group) => (
        <div key={group.label ?? "today"} className="contents lg:flex lg:flex-col lg:gap-1">
          {group.label ? <p className="hidden text-white/60 lg:block">{group.label}</p> : null}
          {group.links.map((link) => {
            const current = selected(pathname, link.href);
            return (
              <Link
                key={link.href}
                href={link.href}
                aria-current={current ? "page" : undefined}
                className={`border-b-2 pb-0.5 font-semibold no-underline lg:border-b-0 lg:border-l-2 lg:py-1 lg:pl-2 ${
                  current
                    ? "border-[#C83803] text-white"
                    : "border-transparent text-white/80 hover:text-white"
                }`}
              >
                {link.label}
              </Link>
            );
          })}
        </div>
      ))}
    </nav>
  );
}

function StaffNavInner() {
  return <NavLinks pathname={usePathname()} />;
}

export function StaffNav() {
  return (
    <Suspense fallback={<NavLinks pathname={null} />}>
      <StaffNavInner />
    </Suspense>
  );
}
