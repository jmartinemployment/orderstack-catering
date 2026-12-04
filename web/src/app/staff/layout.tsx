import Image from "next/image";
import Link from "next/link";
import { Suspense, type ReactNode } from "react";
import { SiteFooter } from "@/app/site-footer";
import { SiteHeader } from "@/app/site-header";
import { StaffNav } from "@/app/staff/staff-nav";
import { StaffSession } from "@/app/staff/staff-session";

export default function StaffLayout({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-full flex-1 flex-col">
      <SiteHeader />
      <div className="flex flex-1 flex-col bg-white text-black lg:flex-row">
        <aside className="flex w-full shrink-0 flex-col gap-6 bg-[#0B162A] px-4 py-6 text-white lg:w-56">
          <Link href="/dashboard" className="flex items-center">
            <Image src="/images/GeekAtYourSpotWhite.svg" alt="Geek @ Your Spot LLC logo" width={116} height={48} />
          </Link>
          <StaffNav />
          <Suspense fallback={<p className="text-sm text-white/70">Checking sign-in…</p>}>
            <StaffSession />
          </Suspense>
        </aside>
        <div className="min-w-0 flex-1">{children}</div>
      </div>
      <SiteFooter />
    </div>
  );
}
