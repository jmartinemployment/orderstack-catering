import { Suspense } from "react";
import { cookies } from "next/headers";
import { notFound } from "next/navigation";
import { PortalShell } from "@/components/portal/portal-shell";
import { ModuleRenderer } from "@/components/portal/module-renderer";
import { getPublicPortal } from "@/lib/catering-portal";
import { viewMode } from "@/lib/sample-mode";
import { readSession } from "@/lib/session";

async function CustomPortalPageBody({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const session = await readSession(await cookies());
  const isDemo = (await viewMode()) === "demo";
  const portal = await getPublicPortal(session?.accessToken ?? null);
  if (!portal.ok) notFound();

  const { settings, pages } = portal.value;
  const page = pages.find((p) => p.slug.toLowerCase() === slug.toLowerCase());
  if (!page) notFound();

  return (
    <PortalShell settings={settings} pages={pages} account={session !== null} isDemo={isDemo}>
      <div className="mb-6">
        <h1 className="font-[var(--font-sora)] text-3xl font-extrabold text-[var(--portal-fg)]">{page.title}</h1>
      </div>
      <ModuleRenderer modules={page.modules} settings={settings} />
    </PortalShell>
  );
}

export default function CustomPortalPage({ params }: { params: Promise<{ slug: string }> }) {
  return (
    <Suspense
      fallback={
        <PortalShell nav={false}>
          <p className="text-sm text-[var(--portal-muted)]">Loading page…</p>
        </PortalShell>
      }
    >
      <CustomPortalPageBody params={params} />
    </Suspense>
  );
}
