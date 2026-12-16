import Link from "next/link";
import { safeHref, type PortalModule, type PortalSettings } from "@/lib/portal-types";

export function ModuleRenderer({
  modules,
  settings,
}: {
  modules: PortalModule[];
  settings?: PortalSettings | null;
}) {
  const accent = settings?.accentHex || "#C83803";
  if (modules.length === 0) {
    return (
      <section className="rounded-md border border-[var(--portal-line)] bg-[var(--portal-surface)] p-8 text-center">
        <p className="text-sm text-[var(--portal-muted)]">This page has no published content yet.</p>
      </section>
    );
  }

  return (
    <div className="flex flex-col gap-8">
      {modules.map((mod, idx) => {
        const key = `${mod.type}-${idx}`;
        switch (mod.type) {
          case "hero":
            return (
              <section
                key={key}
                className="rounded-lg border border-[var(--portal-line)] bg-[var(--portal-surface)] p-8 sm:p-12"
              >
                <h1 className="font-[var(--font-sora)] text-3xl font-extrabold leading-tight text-[var(--portal-fg)] sm:text-5xl">
                  {mod.heading || settings?.portalTitle || "Catering Portal"}
                </h1>
                {mod.subheading ? (
                  <p className="mt-4 max-w-2xl text-base text-[var(--portal-muted)] sm:text-lg">
                    {mod.subheading}
                  </p>
                ) : null}
                <div className="mt-6 flex flex-wrap gap-3">
                  <Link
                    href={safeHref(mod.ctaHref, "/order")}
                    className="inline-flex items-center rounded-[4px] px-5 py-2.5 text-sm font-semibold text-white no-underline"
                    style={{ backgroundColor: accent }}
                  >
                    {mod.ctaLabel || "Order Online"}
                  </Link>
                  <Link
                    href="/quote"
                    className="inline-flex items-center rounded-[4px] border border-[var(--portal-line)] px-5 py-2.5 text-sm font-semibold text-[var(--portal-fg)] no-underline hover:bg-white/10"
                  >
                    Request a Quote
                  </Link>
                </div>
              </section>
            );

          case "featured_menu":
            return (
              <section
                key={key}
                className="rounded-lg border border-[var(--portal-line)] bg-[var(--portal-surface)] p-6 sm:p-8"
              >
                <h2 className="font-[var(--font-sora)] text-2xl font-bold text-[var(--portal-fg)]">
                  {mod.heading || "Featured Catering Menu"}
                </h2>
                {mod.subheading ? (
                  <p className="mt-2 max-w-2xl text-sm text-[var(--portal-muted)]">{mod.subheading}</p>
                ) : null}
                <div className="mt-5 flex flex-wrap gap-3">
                  <Link
                    href="/order"
                    className="inline-flex items-center rounded-[4px] px-4 py-2 text-sm font-semibold text-white no-underline"
                    style={{ backgroundColor: accent }}
                  >
                    Browse Full Menu
                  </Link>
                </div>
              </section>
            );

          case "quote_cta":
          case "order_now_cta":
            return (
              <section
                key={key}
                className="flex flex-wrap items-center justify-between gap-4 rounded-lg border border-[var(--portal-line)] bg-[var(--portal-surface)] p-6 sm:p-8"
              >
                <div className="max-w-2xl">
                  <h2 className="font-[var(--font-sora)] text-2xl font-bold text-[var(--portal-fg)]">
                    {mod.heading || (mod.type === "quote_cta" ? "Request a Custom Event Quote" : "Order Catering Online")}
                  </h2>
                  {mod.subheading || mod.body ? (
                    <p className="mt-2 text-sm text-[var(--portal-muted)]">{mod.subheading || mod.body}</p>
                  ) : null}
                </div>
                <Link
                  href={safeHref(mod.ctaHref, mod.type === "quote_cta" ? "/quote" : "/order")}
                  className="inline-flex items-center rounded-[4px] px-5 py-2.5 text-sm font-semibold text-white no-underline"
                  style={{ backgroundColor: accent }}
                >
                  {mod.ctaLabel || (mod.type === "quote_cta" ? "Request a Quote" : "Order Now")}
                </Link>
              </section>
            );

          case "allergen_policy":
          case "contact_card":
          case "faq":
          case "testimonial_strip":
          case "rich_text":
          default:
            return (
              <section
                key={key}
                className="rounded-lg border border-[var(--portal-line)] bg-[var(--portal-surface)] p-6 sm:p-8"
              >
                {mod.heading ? (
                  <h2 className="font-[var(--font-sora)] text-xl font-bold text-[var(--portal-fg)]">
                    {mod.heading}
                  </h2>
                ) : null}
                {mod.subheading ? (
                  <p className="mt-1 text-sm font-medium text-[var(--portal-muted)]">{mod.subheading}</p>
                ) : null}
                {mod.body ? (
                  <p className="mt-3 whitespace-pre-line text-sm leading-relaxed text-[var(--portal-fg)]/90">
                    {mod.body}
                  </p>
                ) : null}
                {mod.type === "contact_card" && (settings?.supportEmail || settings?.supportPhone) ? (
                  <p className="mt-4 text-sm font-semibold text-[var(--portal-fg)]">
                    {settings.supportEmail ? (
                      <a href={`mailto:${settings.supportEmail}`} className="underline">
                        {settings.supportEmail}
                      </a>
                    ) : null}
                    {settings.supportEmail && settings.supportPhone ? " · " : ""}
                    {settings.supportPhone ?? ""}
                  </p>
                ) : null}
              </section>
            );
        }
      })}
    </div>
  );
}
