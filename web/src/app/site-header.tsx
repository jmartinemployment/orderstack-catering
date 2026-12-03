"use client";

import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";
import { usePathname } from "next/navigation";
import { siteNav } from "@/app/site-nav";

function selected(pathname: string | null, href: string): boolean {
  return pathname !== null && (pathname === href || pathname.startsWith(`${href}/`));
}

function linkClass(isCurrent: boolean): string {
  return isCurrent
    ? "block py-0.5 text-sm font-semibold leading-snug text-[#8C2703] no-underline"
    : "block py-0.5 text-sm font-semibold leading-snug text-black no-underline hover:text-[#8C2703]";
}

function NavGroups({ pathname, block }: { pathname: string | null; block: "phone" | "desktop" }) {
  const column =
    block === "desktop"
      ? "min-w-0 border-l border-black/10 px-5 first:border-l-0 first:pl-0"
      : "min-w-0 border-t border-black/10 py-4 first:border-t-0 first:pt-0";
  return (
    <>
      {siteNav.map((group) => (
        <div key={group.label} className={column}>
          <p className="text-base font-bold leading-tight text-black">{group.label}</p>
          <ul className="m-0 mt-3 list-none space-y-2 p-0">
            {group.links.map((link) => (
              <li key={link.href}>
                <Link href={link.href} className={linkClass(selected(pathname, link.href))}>
                  {link.label}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </>
  );
}

function Bar({ pathname }: { pathname: string | null }) {
  return (
    <div className="sticky top-0 z-[60] border-b border-black/10 bg-white shadow-sm">
      <header className="lg:hidden">
        <div className="container flex h-16 items-center">
          <Link href="/" className="flex items-center">
            <Image src="/images/GeekAtYourSpot.svg" alt="Geek @ Your Spot LLC logo" width={116} height={48} priority />
          </Link>
        </div>
        <nav aria-label="Site menu" className="container pb-4">
          <NavGroups pathname={pathname} block="phone" />
        </nav>
      </header>
      <header className="hidden lg:block">
        <div className="container flex h-16 items-center">
          <Link href="/" className="flex items-center">
            <Image src="/images/GeekAtYourSpot.svg" alt="Geek @ Your Spot LLC logo" width={116} height={48} priority />
          </Link>
        </div>
        <nav aria-label="Site menu" className="container grid grid-cols-3 border-t border-black/10 py-4">
          <NavGroups pathname={pathname} block="desktop" />
        </nav>
      </header>
    </div>
  );
}

function SiteHeaderInner() {
  return <Bar pathname={usePathname()} />;
}

export function SiteHeader() {
  return (
    <Suspense fallback={<Bar pathname={null} />}>
      <SiteHeaderInner />
    </Suspense>
  );
}
