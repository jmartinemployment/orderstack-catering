import Link from "next/link";
import { Suspense, type ReactNode } from "react";
import { cookies } from "next/headers";
import { StaffBusiness } from "@/app/staff/staff-business";
import { StaffNavScoped } from "@/app/staff/staff-nav-scoped";
import { StaffSession } from "@/app/staff/staff-session";
import { StaffTopBar } from "@/app/staff/staff-topbar";
import { LiveUpdates } from "@/app/staff/live-updates";
import { ThemeToggle } from "@/components/theme-toggle";
import { MobileNavSheet } from "@/components/ui/sheet";
import { Skeleton } from "@/components/ui/skeleton";
import { activeBusiness } from "@/lib/active-business";
import { viewMode } from "@/lib/sample-mode";
import { readSession } from "@/lib/session";

async function LiveUpdatesBound() {
  const session = await readSession(await cookies());
  if (!session || session.demo) return null;
  const businessId = await activeBusiness(session.accessToken);
  return <LiveUpdates businessId={businessId} />;
}

async function DemoRibbon() {
  if ((await viewMode()) !== "demo") return null;
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/15 bg-[#025E73] px-4 py-2 text-xs text-white lg:px-8">
      <span>
        <strong>Demonstration Mode</strong>: Brickell Table Catering sandbox. Changes do not affect live portals.
      </span>
      <div className="flex items-center gap-2">
        <a
          href="/api/auth/demo?view=client"
          className="rounded-[4px] bg-[#0B162A] px-2.5 py-1 font-semibold text-white no-underline hover:bg-[#132340]"
        >
          Switch to White-Label Client View
        </a>
        <Link
          href="/"
          className="rounded-[4px] border border-white/30 px-2.5 py-1 font-semibold text-white no-underline hover:bg-white/10"
        >
          Exit Demo
        </Link>
      </div>
    </div>
  );
}

function SidebarContent() {
  return (
    <>
      <Suspense fallback={<Skeleton className="h-14 w-full bg-[#132340]" />}>
        <StaffBusiness />
      </Suspense>
      <div className="flex-1 overflow-y-auto">
        <Suspense fallback={<div className="grid gap-2"><Skeleton className="h-8 bg-[#132340]" /><Skeleton className="h-8 bg-[#132340]" /><Skeleton className="h-8 bg-[#132340]" /></div>}>
          <StaffNavScoped />
        </Suspense>
      </div>
      <div className="flex flex-col gap-3 border-t border-white/15 pt-4">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs text-white/60">Appearance</span>
          <ThemeToggle />
        </div>
        <Suspense fallback={<Skeleton className="h-10 w-full bg-[#132340]" />}>
          <StaffSession />
        </Suspense>
      </div>
    </>
  );
}

/** Dedicated dark-first Geek-Cater Operational App Shell (zero marketing SiteHeader/SiteFooter chrome). */
export default function StaffLayout({ children }: { children: ReactNode }) {
  return (
    <div className="staff-shell flex min-h-screen flex-1 flex-col bg-[var(--canvas)] text-[var(--ink)] lg:flex-row">
      {/* Desktop Left Rail */}
      <aside className="hidden w-60 shrink-0 flex-col gap-5 border-r border-white/15 bg-[#0B162A] px-4 py-5 text-white lg:sticky lg:top-0 lg:flex lg:h-screen">
        <Link href="/dashboard" className="flex items-center gap-2 border-b border-white/15 pb-3 text-white no-underline">
          <span className="inline-block h-2.5 w-2.5 rounded-full bg-[#C83803]" aria-hidden />
          <span className="font-[var(--font-sora)] text-lg font-extrabold tracking-tight">Geek-Cater</span>
        </Link>
        <SidebarContent />
      </aside>

      {/* Main Content Area */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Single compact mobile header bar */}
        <header className="sticky top-0 z-40 flex h-14 items-center justify-between border-b border-white/15 bg-[#0B162A] px-4 text-white lg:hidden">
          <div className="flex items-center gap-2.5">
            <MobileNavSheet title="Geek-Cater">
              <SidebarContent />
            </MobileNavSheet>
            <Link href="/dashboard" className="font-[var(--font-sora)] text-base font-extrabold text-white no-underline">
              Geek-Cater
            </Link>
          </div>
          <ThemeToggle />
        </header>

        <Suspense fallback={null}>
          <DemoRibbon />
        </Suspense>
        <Suspense fallback={null}>
          <LiveUpdatesBound />
        </Suspense>
        <Suspense fallback={<div className="h-14 border-b border-[var(--line)] bg-[var(--surface)]" />}>
          <StaffTopBar />
        </Suspense>
        <div className="flex-1">{children}</div>
      </div>
    </div>
  );
}
