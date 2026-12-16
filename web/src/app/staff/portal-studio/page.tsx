import { Suspense } from "react";
import { cookies } from "next/headers";
import Link from "next/link";
import { StaffPage } from "@/app/staff/staff-page";
import {
  addAliasAction,
  deleteAliasAction,
  deletePageAction,
  savePageAction,
  saveSkinAction,
  verifyAliasAction,
} from "@/app/staff/portal-studio/actions";
import { activeBusiness } from "@/lib/active-business";
import { getPortalSettings, listPortalAliases, listPortalPages } from "@/lib/catering-portal";
import { readSession } from "@/lib/session";
import { friendlyError } from "@/lib/user-errors";
import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/cn";

type StudioTab = "skin" | "domain" | "pages";

async function PortalStudioContent({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string | string[]; notice?: string | string[] }>;
}) {
  const params = await searchParams;
  const rawTab = typeof params.tab === "string" ? params.tab : "skin";
  const tab: StudioTab = rawTab === "domain" || rawTab === "pages" ? rawTab : "skin";
  const notice = typeof params.notice === "string" ? params.notice : null;

  const session = await readSession(await cookies());
  if (!session) return <Alert tone="warn">Sign in as a portal administrator to customize your white-label portal.</Alert>;

  const businessId = await activeBusiness(session.accessToken);
  const [settingsRes, pagesRes, aliasesRes] = await Promise.all([
    getPortalSettings(session.accessToken),
    listPortalPages(session.accessToken),
    businessId ? listPortalAliases(session.accessToken, businessId) : Promise.resolve({ ok: true as const, value: [] }),
  ]);

  const tabs: { id: StudioTab; label: string }[] = [
    { id: "skin", label: "Skin & Branding" },
    { id: "domain", label: "Custom Domain (Portal Alias)" },
    { id: "pages", label: "Pages & Modules" },
  ];

  return (
    <div className="flex flex-col gap-6">
      {notice ? <Alert tone="info">{notice}</Alert> : null}

      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--line)] pb-3">
        <nav aria-label="Portal Studio sections" className="flex flex-wrap gap-1">
          {tabs.map((item) => (
            <Link
              key={item.id}
              href={`/portal-studio?tab=${item.id}`}
              className={cn(
                "rounded px-3 py-2 text-sm font-medium no-underline transition-colors",
                item.id === tab
                  ? "bg-[#C83803] text-white"
                  : "text-[var(--ink-soft)] hover:bg-[var(--surface-hover)] hover:text-[var(--ink)]",
              )}
            >
              {item.label}
            </Link>
          ))}
        </nav>
        <Link
          href="/portal"
          target="_blank"
          className="btn border border-[var(--line)] bg-[var(--surface-alt)] text-sm text-[var(--ink)] no-underline hover:bg-[var(--surface-hover)]"
        >
          Preview Client Portal
        </Link>
      </div>

      {tab === "skin" ? (
        <Card className="p-6">
          <h2 className="font-[var(--font-sora)] text-xl font-bold">White-Label Skin &amp; Identity</h2>
          <p className="mt-1 text-sm text-[var(--ink-soft)]">
            Customize colors, theme, support info, and branding shown to clients on your portal and custom domain.
          </p>
          {!settingsRes.ok ? (
            <Alert tone="error" className="mt-4">
              {friendlyError(settingsRes.status, "load portal settings", settingsRes.detail)}
            </Alert>
          ) : (
            <form action={saveSkinAction} className="mt-5 grid gap-4 sm:grid-cols-2">
              <label className="grid gap-1 text-sm">
                Portal title
                <input
                  name="portalTitle"
                  required
                  maxLength={120}
                  defaultValue={settingsRes.value.portalTitle}
                  className="h-10 rounded border border-[var(--line)] px-3"
                />
              </label>
              <label className="grid gap-1 text-sm">
                Theme mode
                <select
                  name="themeMode"
                  defaultValue={settingsRes.value.themeMode}
                  className="h-10 rounded border border-[var(--line)] px-3"
                >
                  <option value="dark">Dark (Midnight Navy)</option>
                  <option value="light">Light (Daylight)</option>
                </select>
              </label>
              <label className="grid gap-1 text-sm">
                Primary canvas color (Hex)
                <input
                  name="primaryHex"
                  required
                  defaultValue={settingsRes.value.primaryHex}
                  pattern="^#[0-9A-Fa-f]{6}$"
                  className="h-10 rounded border border-[var(--line)] px-3 font-mono"
                />
              </label>
              <label className="grid gap-1 text-sm">
                Accent / button color (Hex)
                <input
                  name="accentHex"
                  required
                  defaultValue={settingsRes.value.accentHex}
                  pattern="^#[0-9A-Fa-f]{6}$"
                  className="h-10 rounded border border-[var(--line)] px-3 font-mono"
                />
              </label>
              <label className="grid gap-1 text-sm">
                Card surface color (Hex)
                <input
                  name="surfaceHex"
                  required
                  defaultValue={settingsRes.value.surfaceHex}
                  pattern="^#[0-9A-Fa-f]{6}$"
                  className="h-10 rounded border border-[var(--line)] px-3 font-mono"
                />
              </label>
              <label className="grid gap-1 text-sm">
                Typography pair
                <select
                  name="fontPair"
                  defaultValue={settingsRes.value.fontPair}
                  className="h-10 rounded border border-[var(--line)] px-3"
                >
                  <option value="sora-figtree">Sora + Figtree</option>
                  <option value="inter-system">Inter + System</option>
                  <option value="playfair-lato">Playfair + Lato</option>
                </select>
              </label>
              <label className="grid gap-1 text-sm">
                Logo URL (https:// or /path)
                <input
                  name="logoUrl"
                  defaultValue={settingsRes.value.logoUrl ?? ""}
                  className="h-10 rounded border border-[var(--line)] px-3"
                />
              </label>
              <label className="grid gap-1 text-sm">
                Support email
                <input
                  name="supportEmail"
                  type="email"
                  defaultValue={settingsRes.value.supportEmail ?? ""}
                  className="h-10 rounded border border-[var(--line)] px-3"
                />
              </label>
              <label className="grid gap-1 text-sm">
                Support phone
                <input
                  name="supportPhone"
                  defaultValue={settingsRes.value.supportPhone ?? ""}
                  className="h-10 rounded border border-[var(--line)] px-3"
                />
              </label>
              <label className="grid gap-1 text-sm sm:col-span-2">
                Footer text
                <input
                  name="footerText"
                  maxLength={400}
                  defaultValue={settingsRes.value.footerText ?? ""}
                  className="h-10 rounded border border-[var(--line)] px-3"
                />
              </label>
              <label className="flex items-center gap-2 text-sm sm:col-span-2">
                <input type="checkbox" name="showPoweredBy" defaultChecked={settingsRes.value.showPoweredBy} className="h-4 w-4" />
                Display &ldquo;Powered by Geek-Cater&rdquo; badge in portal footer (off by default for full white-label)
              </label>
              <div className="sm:col-span-2">
                <button type="submit" className="btn btn-primary">Save skin &amp; branding</button>
              </div>
            </form>
          )}
        </Card>
      ) : null}

      {tab === "domain" ? (
        <Card className="p-6 flex flex-col gap-5">
          <div>
            <h2 className="font-[var(--font-sora)] text-xl font-bold">Custom Domain (DNN Portal Alias)</h2>
            <p className="mt-1 text-sm text-[var(--ink-soft)]">
              Connect your own domain (for example <code className="font-mono">order.xyzcatering.com</code>) so buyers can browse your menu,
              request quotes, and check out anonymously under your brand. Point a <code className="font-mono">CNAME</code> record to{" "}
              <code className="font-mono">cname.vercel-dns.com</code> and click Verify.
            </p>
          </div>

          {!aliasesRes.ok ? (
            <Alert tone="error">{friendlyError(aliasesRes.status, "load custom domains", aliasesRes.detail)}</Alert>
          ) : aliasesRes.value.length === 0 ? (
            <p className="text-sm text-[var(--ink-soft)]">No custom domains connected yet.</p>
          ) : (
            <ul className="divide-y divide-[var(--line)] border-y border-[var(--line)]">
              {aliasesRes.value.map((alias) => (
                <li key={alias.host} className="flex flex-wrap items-center justify-between gap-3 py-3">
                  <div className="flex items-center gap-2.5">
                    <span className="font-mono text-sm font-semibold">{alias.host}</span>
                    {alias.verifiedAt ? (
                      <Badge tone="success">Verified</Badge>
                    ) : (
                      <Badge tone="warn">DNS Pending</Badge>
                    )}
                    {alias.isPrimary ? <Badge tone="info">Primary</Badge> : null}
                  </div>
                  <div className="flex items-center gap-2">
                    <form action={verifyAliasAction}>
                      <input type="hidden" name="host" value={alias.host} />
                      <button type="submit" className="btn border border-[var(--line)] bg-[var(--surface-alt)] text-xs text-[var(--ink)]">
                        Verify DNS
                      </button>
                    </form>
                    <form action={deleteAliasAction}>
                      <input type="hidden" name="host" value={alias.host} />
                      <button type="submit" className="text-xs font-semibold text-[#ff9473] hover:underline">
                        Remove
                      </button>
                    </form>
                  </div>
                </li>
              ))}
            </ul>
          )}

          <form action={addAliasAction} className="flex flex-wrap items-end gap-3">
            <label className="grid gap-1 text-sm">
              Add custom domain
              <input
                name="host"
                required
                placeholder="order.xyzcatering.com"
                className="h-10 w-72 rounded border border-[var(--line)] px-3 font-mono text-sm"
              />
            </label>
            <button type="submit" className="btn btn-primary">Connect domain</button>
          </form>
        </Card>
      ) : null}

      {tab === "pages" ? (
        <div className="flex flex-col gap-6">
          <Card className="p-6">
            <h2 className="font-[var(--font-sora)] text-xl font-bold">Portal Pages</h2>
            <p className="mt-1 text-sm text-[var(--ink-soft)]">
              Manage public and client-only pages shown in your white-label portal navigation.
            </p>
            {!pagesRes.ok ? (
              <Alert tone="error" className="mt-4">{friendlyError(pagesRes.status, "load portal pages", pagesRes.detail)}</Alert>
            ) : (
              <ul className="mt-4 divide-y divide-[var(--line)] border-y border-[var(--line)]">
                {pagesRes.value.map((page) => (
                  <li key={page.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                    <div>
                      <span className="font-semibold">{page.title}</span>{" "}
                      <span className="font-mono text-xs text-[var(--ink-soft)]">/page/{page.slug}</span>
                      <div className="mt-1 flex flex-wrap gap-1.5">
                        <Badge tone={page.published ? "success" : "neutral"}>{page.published ? "Published" : "Draft"}</Badge>
                        <Badge tone="info">{page.visibility.replaceAll("_", " ")}</Badge>
                        <Badge tone="neutral">{page.modules.length} module(s)</Badge>
                      </div>
                    </div>
                    {page.slug !== "home" ? (
                      <form action={deletePageAction}>
                        <input type="hidden" name="id" value={page.id} />
                        <button type="submit" className="text-xs font-semibold text-[#ff9473] hover:underline">
                          Delete
                        </button>
                      </form>
                    ) : null}
                  </li>
                ))}
              </ul>
            )}
          </Card>

          <Card className="p-6">
            <h3 className="font-[var(--font-sora)] text-lg font-bold">Add Custom Page</h3>
            <form action={savePageAction} className="mt-4 grid gap-4 sm:grid-cols-2">
              <label className="grid gap-1 text-sm">
                Page title
                <input name="title" required maxLength={100} placeholder="Wedding Packages" className="h-10 rounded border border-[var(--line)] px-3" />
              </label>
              <label className="grid gap-1 text-sm">
                URL slug (lowercase, hyphens)
                <input name="slug" required pattern="^[a-z0-9][a-z0-9-]{0,62}$" placeholder="wedding-packages" className="h-10 rounded border border-[var(--line)] px-3 font-mono text-sm" />
              </label>
              <label className="grid gap-1 text-sm">
                Visibility
                <select name="visibility" defaultValue="public_anonymous" className="h-10 rounded border border-[var(--line)] px-3">
                  <option value="public_anonymous">Public (anonymous &amp; signed-in)</option>
                  <option value="authenticated_client">Signed-in clients only</option>
                  <option value="staff_only">Staff preview only</option>
                </select>
              </label>
              <label className="grid gap-1 text-sm">
                Primary content module
                <select name="moduleType" defaultValue="rich_text" className="h-10 rounded border border-[var(--line)] px-3">
                  <option value="hero">Hero banner</option>
                  <option value="rich_text">Rich text section</option>
                  <option value="featured_menu">Featured menu callout</option>
                  <option value="quote_cta">Quote request callout</option>
                  <option value="order_now_cta">Order online callout</option>
                  <option value="allergen_policy">Allergen &amp; safety policy</option>
                  <option value="faq">FAQ section</option>
                  <option value="contact_card">Contact card</option>
                  <option value="testimonial_strip">Client testimonials</option>
                </select>
              </label>
              <label className="grid gap-1 text-sm">
                Module heading
                <input name="heading" maxLength={160} placeholder="Full-Service Wedding Catering" className="h-10 rounded border border-[var(--line)] px-3" />
              </label>
              <label className="grid gap-1 text-sm">
                Navigation order
                <input name="navOrder" type="number" defaultValue={10} className="h-10 rounded border border-[var(--line)] px-3" />
              </label>
              <label className="grid gap-1 text-sm sm:col-span-2">
                Content body
                <textarea name="body" rows={4} maxLength={6000} placeholder="Describe packages, minimums, staffing, and tasting options..." className="rounded border border-[var(--line)] px-3 py-2" />
              </label>
              <label className="grid gap-1 text-sm">
                Button label (optional)
                <input name="ctaLabel" maxLength={60} placeholder="Request a Quote" className="h-10 rounded border border-[var(--line)] px-3" />
              </label>
              <label className="grid gap-1 text-sm">
                Button link (optional, /path or https://)
                <input name="ctaHref" maxLength={200} placeholder="/quote" className="h-10 rounded border border-[var(--line)] px-3" />
              </label>
              <div className="flex flex-wrap gap-6 sm:col-span-2">
                <label className="flex items-center gap-2 text-sm">
                  <input type="checkbox" name="showInNav" defaultChecked className="h-4 w-4" />
                  Show in portal navigation
                </label>
                <label className="flex items-center gap-2 text-sm">
                  <input type="checkbox" name="published" defaultChecked className="h-4 w-4" />
                  Published immediately
                </label>
              </div>
              <div className="sm:col-span-2">
                <button type="submit" className="btn btn-primary">Create page</button>
              </div>
            </form>
          </Card>
        </div>
      ) : null}
    </div>
  );
}

export default function PortalStudioPage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string | string[]; notice?: string | string[] }>;
}) {
  return (
    <StaffPage
      title="Portal Studio"
      lede="Configure your white-label skin, verified custom domain alias, and client-facing portal pages."
    >
      <Suspense fallback={<Skeleton className="h-72 w-full" />}>
        <PortalStudioContent searchParams={searchParams} />
      </Suspense>
    </StaffPage>
  );
}
