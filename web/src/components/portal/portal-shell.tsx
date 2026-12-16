import Link from "next/link";
import type { CSSProperties, ReactNode } from "react";
import type { TenantBrand } from "@/lib/catering-public";
import { safeHex, safeHref, type PortalPage, type PortalSettings } from "@/lib/portal-types";

/**
 * White-Label DNN-style Client Portal Shell (replaces GuestShell).
 * Renders purely in the caterer's own brand tokens and navigation.
 * Zero platform branding unless settings.showPoweredBy === true.
 */
export function PortalShell({
  brand,
  settings,
  pages,
  children,
  account = false,
  nav = true,
  isDemo = false,
}: {
  brand?: TenantBrand | null;
  settings?: PortalSettings | null;
  pages?: PortalPage[];
  children: ReactNode;
  account?: boolean;
  nav?: boolean;
  isDemo?: boolean;
}) {
  const title = settings?.portalTitle || brand?.displayName || "Catering Portal";
  const logoUrl = settings?.logoUrl || brand?.logoUrl || null;
  const theme = settings?.themeMode === "light" ? "light" : "dark";
  const accent = safeHex(settings?.accentHex || brand?.accent, "#C83803");
  const primary = safeHex(settings?.primaryHex, theme === "light" ? "#F8FAFC" : "#0B162A");
  const surface = safeHex(settings?.surfaceHex, theme === "light" ? "#FFFFFF" : "#132340");

  const style = {
    "--portal-bg": primary,
    "--portal-surface": surface,
    "--portal-accent": accent,
    "--tenant-accent": accent,
  } as CSSProperties;

  const customPages = (pages ?? []).filter(
    (p) => p.published && p.showInNav && p.slug !== "home" && p.slug !== "menu" && p.slug !== "quote" && p.slug !== "my-orders",
  );
  const supportEmail = settings?.supportEmail || brand?.replyToEmail || null;
  const supportPhone = settings?.supportPhone || null;
  const footerText = settings?.footerText || brand?.footerText || null;

  return (
    <div className="portal-shell flex min-h-screen flex-col" data-portal-theme={theme} style={style}>
      {isDemo ? (
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/15 bg-[#025E73] px-4 py-2 text-xs text-white">
          <span>
            <strong>Demonstration Client Portal</strong>: previewing white-label buyer experience.
          </span>
          <a
            href="/api/auth/demo?view=admin"
            className="rounded-[4px] bg-[#0B162A] px-2.5 py-1 font-semibold text-white no-underline hover:bg-[#132340]"
          >
            Back to Staff Dashboard
          </a>
        </div>
      ) : null}

      <header className="border-b border-[var(--portal-line)] bg-[var(--portal-surface)]">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-4 py-3.5">
          <Link
            href={nav ? "/portal" : "#"}
            className="flex items-center gap-3 font-[var(--font-sora)] text-lg font-extrabold text-[var(--portal-fg)] no-underline"
          >
            {logoUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={logoUrl} alt={title} className="h-10 max-w-48 object-contain" />
            ) : (
              <span>{title}</span>
            )}
          </Link>

          <nav aria-label="Portal navigation" className="flex flex-wrap items-center gap-4 text-sm font-medium">
            {nav ? (
              <>
                <Link href="/portal" className="text-[var(--portal-fg)] no-underline hover:underline">
                  Home
                </Link>
                <Link href="/order" className="text-[var(--portal-fg)] no-underline hover:underline">
                  Order Now
                </Link>
                <Link href="/quote" className="text-[var(--portal-fg)] no-underline hover:underline">
                  Request a Quote
                </Link>
                {account ? (
                  <Link href="/my-orders" className="text-[var(--portal-fg)] no-underline hover:underline">
                    My Orders
                  </Link>
                ) : null}
                {customPages.map((p) => (
                  <Link key={p.id} href={`/page/${p.slug}`} className="text-[var(--portal-fg)] no-underline hover:underline">
                    {p.title}
                  </Link>
                ))}
                {(settings?.headerLinks ?? []).map((link) => (
                  <Link
                    key={`${link.label}-${link.href}`}
                    href={safeHref(link.href, "/portal")}
                    className="text-[var(--portal-fg)] no-underline hover:underline"
                  >
                    {link.label}
                  </Link>
                ))}
              </>
            ) : null}

            {account ? (
              <form action="/api/auth/logout" method="post">
                <button
                  type="submit"
                  className="rounded-[4px] border border-[var(--portal-line)] px-3 py-1.5 text-xs font-semibold text-[var(--portal-fg)] hover:bg-white/10"
                >
                  Sign out
                </button>
              </form>
            ) : nav ? (
              <a
                href="/api/auth/login?next=/my-orders"
                className="rounded-[4px] px-3 py-1.5 text-xs font-semibold text-white no-underline"
                style={{ backgroundColor: accent }}
              >
                Client Sign In
              </a>
            ) : null}
          </nav>
        </div>
      </header>

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8">{children}</main>

      <footer className="border-t border-[var(--portal-line)] bg-[var(--portal-surface)] text-sm text-[var(--portal-muted)]">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-4 py-5">
          <div className="grid gap-1">
            {footerText ? <p>{footerText}</p> : null}
            <p className="text-xs">
              © {title}
              {supportEmail ? (
                <>
                  {" · "}
                  <a href={`mailto:${supportEmail}`} className="text-[var(--portal-fg)] underline">
                    {supportEmail}
                  </a>
                </>
              ) : null}
              {supportPhone ? ` · ${supportPhone}` : ""}
            </p>
          </div>
          {settings?.showPoweredBy ? (
            <p className="text-xs text-[var(--portal-muted)]">Powered by Geek-Cater</p>
          ) : null}
        </div>
      </footer>
    </div>
  );
}
