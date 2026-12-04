import { Suspense, type ReactNode } from "react";
import { SiteFooter } from "@/app/site-footer";
import { SiteHeader } from "@/app/site-header";
import { StaffNav } from "@/app/staff/staff-nav";
import { StaffSession } from "@/app/staff/staff-session";
import { sampleOn } from "@/lib/sample-mode";

export default async function StaffLayout({ children }: { children: ReactNode }) {
  const sample = await sampleOn();
  return (
    <div className="flex min-h-full flex-1 flex-col">
      <SiteHeader />
      <div className="flex flex-1 flex-col bg-white text-black lg:flex-row">
        <aside className="flex w-full shrink-0 flex-col gap-6 bg-[#0B162A] px-4 py-6 text-white lg:w-56">
          <StaffNav />
          {sample ? (
            <a href="/api/sample?on=0" className="text-sm font-semibold text-white no-underline">Live book</a>
          ) : (
            <a href="/api/sample?on=1" className="text-sm font-semibold text-white no-underline">Sample book</a>
          )}
          <Suspense fallback={<p className="text-sm text-white/70">Checking sign-in…</p>}>
            <StaffSession />
          </Suspense>
        </aside>
        <div className="min-w-0 flex-1">
          {sample ? (
            <p className="border-b border-black/10 bg-[#023059] px-6 py-3 text-sm text-white lg:px-10">
              Sample book. These jobs, quotes, and balances are not saved.{" "}
              <a href="/api/sample?on=0" className="font-semibold text-white">Open the live book.</a>
            </p>
          ) : null}
          {children}
        </div>
      </div>
      <SiteFooter />
    </div>
  );
}
