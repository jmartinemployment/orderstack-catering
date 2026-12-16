import { Suspense, type ReactNode } from "react";
import { cookies } from "next/headers";
import { SiteFooter } from "@/app/site-footer";
import { SiteHeader } from "@/app/site-header";
import { StaffBusiness } from "@/app/staff/staff-business";
import { StaffNavScoped } from "@/app/staff/staff-nav-scoped";
import { StaffSession } from "@/app/staff/staff-session";
import { StaffTopBar } from "@/app/staff/staff-topbar";
import { LiveUpdates } from "@/app/staff/live-updates";
import { activeBusiness } from "@/lib/active-business";
import { viewMode } from "@/lib/sample-mode";
import { readSession } from "@/lib/session";

async function LiveUpdatesBound() {
  const session = await readSession(await cookies());
  if (!session || session.demo) return null;
  const businessId = await activeBusiness(session.accessToken);
  return <LiveUpdates businessId={businessId} />;
}

async function SampleBanner() {
  if ((await viewMode()) !== "demo") return null;
  return (
    <p className="border-b border-black/10 bg-[#023059] px-6 py-3 text-sm text-white lg:px-10">
      Signed in as Demo. Brickell Table Catering, a made-up caterer, is populated on this login with its West Kitchen and Downtown Kitchen. Saves stay off the live kitchen.
    </p>
  );
}

export default function StaffLayout({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-full flex-1 flex-col">
      <SiteHeader />
      <div className="flex flex-1 flex-col bg-white text-black lg:flex-row">
        <aside className="flex w-full shrink-0 flex-col gap-6 bg-[#0B162A] px-4 py-6 text-white lg:w-56">
          <Suspense fallback={null}>
            <StaffBusiness />
          </Suspense>
          <Suspense fallback={null}>
            <StaffNavScoped />
          </Suspense>
          <Suspense fallback={<p className="text-sm text-white/70">Checking sign-in…</p>}>
            <StaffSession />
          </Suspense>
        </aside>
        <div className="min-w-0 flex-1">
          <Suspense fallback={null}>
            <SampleBanner />
          </Suspense>
          {/* One live connection per active business: switching portals cleanly reconnects to the new business's SignalR groups. */}
          <Suspense fallback={null}>
            <LiveUpdatesBound />
          </Suspense>
          <Suspense fallback={<div className="h-16 border-b border-black/10" />}>
            <StaffTopBar />
          </Suspense>
          {children}
        </div>
      </div>
      <SiteFooter />
    </div>
  );
}
