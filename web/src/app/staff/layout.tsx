import { Suspense, type ReactNode } from "react";
import { SiteFooter } from "@/app/site-footer";
import { SiteHeader } from "@/app/site-header";
import { StaffNav } from "@/app/staff/staff-nav";
import { StaffSession } from "@/app/staff/staff-session";
import { viewMode } from "@/lib/sample-mode";

async function SampleSwitch() {
  const mode = await viewMode();
  if (mode === "demo") return null;
  return mode === "sample" ? (
    <a href="/api/sample?on=0" className="text-sm font-semibold text-white no-underline">Live book</a>
  ) : (
    <a href="/api/sample?on=1" className="text-sm font-semibold text-white no-underline">Sample book</a>
  );
}

async function SampleBanner() {
  const mode = await viewMode();
  if (mode === "demo") {
    return (
      <p className="border-b border-black/10 bg-[#023059] px-6 py-3 text-sm text-white lg:px-10">
        Demo. Taipa Kendall and Taipa Coral Gables, from the OrderStack book. These checks are not saved. Sign out to leave.
      </p>
    );
  }
  if (mode !== "sample") return null;
  return (
    <p className="border-b border-black/10 bg-[#023059] px-6 py-3 text-sm text-white lg:px-10">
      Sample book. Taipa Kendall and Taipa Coral Gables, from the OrderStack book. Nothing here is saved.{" "}
      <a href="/api/sample?on=0" className="font-semibold text-white">Open the live book.</a>
    </p>
  );
}

export default function StaffLayout({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-full flex-1 flex-col">
      <SiteHeader />
      <div className="flex flex-1 flex-col bg-white text-black lg:flex-row">
        <aside className="flex w-full shrink-0 flex-col gap-6 bg-[#0B162A] px-4 py-6 text-white lg:w-56">
          <StaffNav />
          <Suspense fallback={null}>
            <SampleSwitch />
          </Suspense>
          <Suspense fallback={<p className="text-sm text-white/70">Checking sign-in…</p>}>
            <StaffSession />
          </Suspense>
        </aside>
        <div className="min-w-0 flex-1">
          <Suspense fallback={null}>
            <SampleBanner />
          </Suspense>
          {children}
        </div>
      </div>
      <SiteFooter />
    </div>
  );
}
