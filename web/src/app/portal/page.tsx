import { Suspense } from "react";
import { cookies } from "next/headers";
import Link from "next/link";
import { PortalShell } from "@/components/portal/portal-shell";
import { ModuleRenderer } from "@/components/portal/module-renderer";
import { getPublicPortal } from "@/lib/catering-portal";
import { viewMode } from "@/lib/sample-mode";
import { readSession } from "@/lib/session";

async function PortalHomeContent() {
  const session = await readSession(await cookies());
  const isDemo = (await viewMode()) === "demo";
  const portal = await getPublicPortal(session?.accessToken ?? null);

  if (!portal.ok) {
    return (
      <PortalShell account={session !== null} nav={false} isDemo={isDemo}>
        <section className="mx-auto max-w-xl rounded-lg border border-[var(--portal-line)] bg-[var(--portal-surface)] p-8 text-center">
          <h1 className="font-[var(--font-sora)] text-2xl font-extrabold text-[var(--portal-fg)]">
            Portal Not Available
          </h1>
          <p className="mt-3 text-sm text-[var(--portal-muted)]">
            Sign in with your catering portal account or visit your caterer&apos;s custom domain to place an order.
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <a href="/api/auth/login?next=/portal" className="btn btn-primary no-underline">
              Portal Sign In
            </a>
            <Link
              href="/"
              className="btn border border-[var(--portal-line)] text-[var(--portal-fg)] no-underline hover:bg-white/10"
            >
              Return Home
            </Link>
          </div>
        </section>
      </PortalShell>
    );
  }

  const { settings, pages } = portal.value;
  const homePage = pages.find((p) => p.slug === "home") ?? pages[0];

  return (
    <PortalShell settings={settings} pages={pages} account={session !== null} isDemo={isDemo}>
      <ModuleRenderer modules={homePage?.modules ?? []} settings={settings} />
    </PortalShell>
  );
}

export default function ClientPortalHomePage() {
  return (
    <Suspense
      fallback={
        <PortalShell nav={false}>
          <p className="text-sm text-[var(--portal-muted)]">Loading portal…</p>
        </PortalShell>
      }
    >
      <PortalHomeContent />
    </Suspense>
  );
}
