import Image from "next/image";
import Link from "next/link";
import { Suspense, type ReactNode } from "react";
import { StaffSession } from "@/app/staff/staff-session";

const links = [
  { href: "/dashboard", label: "Today" },
  { href: "/menu", label: "Menu" },
  { href: "/jobs", label: "Jobs" },
  { href: "/kitchen", label: "Kitchen" },
  { href: "/drive", label: "Drive" },
  { href: "/quotes", label: "Quotes" },
  { href: "/accounts", label: "Accounts" },
  { href: "/settings", label: "Settings" },
];

export default function StaffLayout({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-full flex-1">
      <aside className="flex w-56 shrink-0 flex-col gap-6 border-r border-black/10 px-4 py-6 dark:border-white/10">
        <Link href="/dashboard" className="flex items-center">
          <Image src="/images/GeekAtYourSpot.svg" alt="Geek @ Your Spot LLC logo" width={116} height={48} />
        </Link>
        <nav className="flex flex-col gap-2 text-sm">
          {links.map((link) => (
            <Link key={link.href} href={link.href} className="rounded px-2 py-1 hover:bg-black/5 dark:hover:bg-white/10">
              {link.label}
            </Link>
          ))}
        </nav>
        <Suspense fallback={<p className="text-sm text-zinc-500">Checking sign-in…</p>}>
          <StaffSession />
        </Suspense>
      </aside>
      <div className="min-w-0 flex-1">{children}</div>
    </div>
  );
}
