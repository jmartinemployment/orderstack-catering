import Link from "next/link";
import type { CSSProperties, ReactNode } from "react";
import type { TenantBrand } from "@/lib/catering-public";

/** A brand accent is used only when it is a plain hex color, so nothing else reaches the page's style. */
const HEX = /^#[0-9a-f]{6}$/i;

/**
 * The frame of every guest storefront page (Sprint 5): the business's own logo or name, its links, and its footer and reply-to, all
 * from TenantBrand. It never names the platform, and its colors come only from the theme tokens in globals.css. A signed-in client
 * (account) also gets Sign out; nav false leaves out Order and Request a quote, for someone who is not a client yet.
 */
export function GuestShell({
  brand,
  children,
  account = false,
  nav = true,
}: {
  brand: TenantBrand | null;
  children: ReactNode;
  account?: boolean;
  nav?: boolean;
}) {
  const style = brand?.accent && HEX.test(brand.accent) ? ({ "--tenant-accent": brand.accent } as CSSProperties) : undefined;
  const name = brand?.displayName ?? "Catering";
  return (
    <div className="guest flex min-h-screen flex-col" style={style}>
      <header className="border-b border-[var(--guest-line)]">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-3 px-4 py-3">
          <Link href={nav ? "/order" : "#"} className="flex items-center gap-3 font-semibold text-[var(--guest-fg)] no-underline">
            {brand?.logoUrl ? (
              // A short-lived signed link to the business's own logo; not optimized through Next's image loader.
              // eslint-disable-next-line @next/next/no-img-element
              <img src={brand.logoUrl} alt={name} className="h-10 max-w-48 object-contain" />
            ) : (
              <span className="text-lg">{name}</span>
            )}
          </Link>
          <nav className="flex flex-wrap items-center gap-4 text-sm font-semibold">
            {nav ? <Link href="/order" className="text-[var(--guest-fg)]">Order</Link> : null}
            {nav ? <Link href="/quote" className="text-[var(--guest-fg)]">Request a quote</Link> : null}
            {account ? (
              <form action="/api/auth/logout" method="post">
                <button type="submit" className="font-semibold text-[var(--guest-fg)] underline">Sign out</button>
              </form>
            ) : null}
          </nav>
        </div>
      </header>
      <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-6">{children}</main>
      <footer className="border-t border-[var(--guest-line)] text-sm text-[var(--guest-muted)]">
        <div className="mx-auto grid max-w-5xl gap-1 px-4 py-4">
          {brand?.footerText ? <p>{brand.footerText}</p> : null}
          {brand?.replyToEmail ? (
            <p>Questions? <a href={`mailto:${brand.replyToEmail}`} className="text-[var(--guest-fg)] underline">{brand.replyToEmail}</a></p>
          ) : null}
          <p>© {name}</p>
        </div>
      </footer>
    </div>
  );
}
