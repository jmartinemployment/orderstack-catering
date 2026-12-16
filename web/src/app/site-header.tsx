"use client";

import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";
import { usePathname } from "next/navigation";

const links = [
  { href: "/api/auth/demo?view=admin", label: "Launch Demonstration", external: true },
  { href: "/api/auth/login", label: "Portal Sign In", external: true },
  { href: "/dashboard", label: "Dashboard", external: false },
];

function selected(pathname: string | null, href: string): boolean {
  return pathname !== null && (pathname === href || pathname.startsWith(`${href}/`));
}

function linkClass(isCurrent: boolean): string {
  return `border-0 border-b-2 bg-transparent pb-0.5 text-sm font-semibold no-underline ${
    isCurrent ? "border-[#C83803] text-[#8C2703]" : "border-transparent text-black hover:text-[#8C2703]"
  }`;
}

function Links({ pathname }: { pathname: string | null }) {
  return (
    <>
      {links.map((link) =>
        link.external ? (
          <a key={link.href} href={link.href} className={linkClass(false)}>
            {link.label}
          </a>
        ) : (
          <Link key={link.href} href={link.href} className={linkClass(selected(pathname, link.href))}>
            {link.label}
          </Link>
        ),
      )}
    </>
  );
}

function Bar({ pathname }: { pathname: string | null }) {
  return (
    <header className="sticky top-0 z-[60] border-b border-black/10 bg-white shadow-sm">
      <div className="container flex h-16 items-center lg:hidden">
        <Link href="/" className="flex items-center">
          <Image src="/images/GeekAtYourSpot.svg" alt="Geek @ Your Spot LLC logo" width={116} height={48} priority />
        </Link>
      </div>
      <nav aria-label="Site" className="container flex flex-wrap items-center justify-center gap-x-5 gap-y-2 pb-3 lg:hidden">
        <Links pathname={pathname} />
      </nav>
      <div className="container relative hidden h-16 items-center lg:flex">
        <Link href="/" className="flex items-center">
          <Image src="/images/GeekAtYourSpot.svg" alt="Geek @ Your Spot LLC logo" width={116} height={48} priority />
        </Link>
        <nav aria-label="Site" className="absolute left-1/2 flex -translate-x-1/2 items-center gap-x-8">
          <Links pathname={pathname} />
        </nav>
      </div>
    </header>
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
