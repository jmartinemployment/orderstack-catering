import { SiteFooter } from "@/app/site-footer";
import { SiteHeader } from "@/app/site-header";

const sections = [
  {
    title: "White-label portals",
    copy: "Every caterer runs customized pages under their own verified domain, skin, and navigation with zero platform clutter.",
    href: "/api/auth/demo?view=client",
    label: "Preview Client Portal",
    ground: "bg-[#023059]",
    link: "text-[#C83803]",
    flip: false,
    cardTitle: "DNN-Style Portal Studio",
    bullets: [
      "Verified custom domain aliases (order.yourcatering.com)",
      "Per-portal skin tokens, custom pages, and visibility rules",
      "Anonymous browsing and quoting on your own domain",
    ],
  },
  {
    title: "Quotes to kitchen in one record",
    copy: "Phone orders, online checkouts, and accepted interactive proposals flow into one live production sheet and four synchronized clocks.",
    href: "/api/auth/demo?view=admin",
    label: "Launch Demonstration",
    ground: "bg-[#024059]",
    link: "text-[#C83803]",
    flip: true,
    cardTitle: "Four Synchronized Clocks",
    bullets: [
      "Kitchen ready, driver pickup, deliver-by, and serve-end",
      "Real-time SignalR updates across sales, kitchen, and dispatch",
      "Automated headcount, deposit, and event-eve reminders",
    ],
  },
  {
    title: "Food suppliers & live margins",
    copy: "Connect Sysco, US Foods, PFG, GFS, Restaurant Depot, or local purveyors. Roll up allergens automatically and raise consolidated POs.",
    href: "/api/auth/demo?view=admin",
    label: "Explore Operations Demo",
    ground: "bg-[#025E73]",
    link: "text-[#0B162A]",
    flip: false,
    cardTitle: "Supplier-to-Event Procurement",
    bullets: [
      "Predefined national purveyors plus custom local suppliers",
      "Live recipe food-cost tracking and target margin alerts",
      "3-way receiving match posted directly to Geek-Accounting",
    ],
  },
  {
    title: "HACCP & offline delivery proof",
    copy: "Log hot and cold holding temperatures in the kitchen and at drop-off, with offline photo, signature, and danger-zone tracking.",
    href: "/api/auth/demo?view=admin",
    label: "See Kitchen & Drive Demo",
    ground: "bg-[#8C4E2A]",
    link: "text-[#0B162A]",
    flip: true,
    cardTitle: "Audit-Ready Delivery & Safety",
    bullets: [
      "US Food Code 41 F cold / 135 F hot danger-zone checks",
      "Offline driver outbox syncs automatically on reconnect",
      "Photo, recipient signature, and corrective-action trail",
    ],
  },
  {
    title: "Built for multi-tenant teams",
    copy: "Provision new portals automatically at SaaS signup with role-scoped access for SuperUsers, Admins, Sales, Kitchen, Drivers, and B2B Clients.",
    href: "/api/auth/login",
    label: "Portal Sign In",
    ground: "bg-[#BF5934]",
    link: "text-[#0B162A]",
    flip: false,
    cardTitle: "Enterprise Identity & Billing",
    bullets: [
      "Role-scoped portal authorizations with zero URL slugs",
      "Card and PayPal deposits through Geek-POS",
      "Invoices, taxes, and supplier bills synced with Geek-Accounting",
    ],
  },
];

const heading = "font-black font-[var(--font-sora)] leading-[0.95] text-white shadow-text";

function FeatureCard({ title, bullets }: { title: string; bullets: string[] }) {
  return (
    <div className="w-full rounded-lg border border-white/15 bg-[#132340]/90 p-6 shadow-box">
      <p className="font-[var(--font-sora)] text-lg font-bold text-white">{title}</p>
      <ul className="mt-4 grid gap-3 text-sm text-white/85">
        {bullets.map((item) => (
          <li key={item} className="flex items-start gap-2.5">
            <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-[#C83803]" aria-hidden />
            <span>{item}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

export default function Home() {
  return (
    <div className="geek-marketing">
      <SiteHeader />
      <main>
        <header className="min-h-screen w-full bg-[#0B162A] lg:hidden">
          <div className="container">
            <div className="grid min-h-screen grid-cols-1 place-items-center py-12">
              <div className="col-span-1">
                <h1 className={`${heading} text-[9vw] sm:text-6xl md:text-7xl`}>
                  Catering portals built for
                  <br />
                  <span className="text-[#C83803]">real kitchens</span>
                </h1>
                <p className="pt-4 text-xl text-white shadow-text">
                  White-label catering portals, interactive proposals, HACCP logs, and supplier purchasing in one platform.
                </p>
                <div className="flex flex-wrap gap-3 pt-6">
                  <a href="/api/auth/demo?view=admin" className="btn btn-primary no-underline">
                    Launch Demonstration
                  </a>
                  <a href="/api/auth/login" className="btn border border-white/25 bg-[#132340] text-white no-underline hover:bg-[#023059]">
                    Portal Sign In
                  </a>
                </div>
              </div>
            </div>
          </div>
        </header>

        <header className="hidden min-h-screen bg-[#0B162A] lg:block">
          <div className="container min-h-screen">
            <div className="grid min-h-screen grid-cols-12 place-items-center gap-x-8">
              <div className="col-span-7">
                <h1 className={`${heading} text-[4rem]`}>
                  Catering portals built for
                  <br />
                  <span className="text-[#C83803]">real kitchens</span>
                </h1>
                <p className="pt-4 text-2xl text-white shadow-text">
                  White-label catering portals, interactive proposals, HACCP logs, and supplier purchasing in one platform.
                </p>
                <div className="flex flex-wrap gap-4 pt-8">
                  <a href="/api/auth/demo?view=admin" className="btn btn-primary no-underline">
                    Launch Demonstration
                  </a>
                  <a href="/api/auth/login" className="btn border border-white/25 bg-[#132340] text-white no-underline hover:bg-[#023059]">
                    Portal Sign In
                  </a>
                </div>
              </div>
              <div className="col-span-5">
                <FeatureCard
                  title="Brickell Table Live Sandbox"
                  bullets={[
                    "Explore Staff Dashboard, Kitchen Board, and Driver Stops",
                    "Toggle instantly into the White-Label Client Portal view",
                    "Zero sign-up required to test every workflow",
                  ]}
                />
              </div>
            </div>
          </div>
        </header>

        {sections.map((section) => (
          <section key={section.title}>
            <div className={`min-h-screen w-full py-12 text-white lg:hidden ${section.ground}`}>
              <div className="container grid gap-6">
                <h2 className={`${heading} text-[6vw] sm:text-4xl md:text-5xl`}>{section.title}</h2>
                <p className="text-base text-white shadow-text">{section.copy}</p>
                <FeatureCard title={section.cardTitle} bullets={section.bullets} />
                <p className="pt-2">
                  <a href={section.href} className={`no-underline hover:underline ${section.link}`}>
                    {section.label}
                  </a>
                </p>
              </div>
            </div>
            <div className={`hidden min-h-screen py-5 text-white lg:block ${section.ground}`}>
              <div className="container grid min-h-screen grid-cols-12 place-items-center gap-x-8">
                {section.flip ? (
                  <div className="col-span-5">
                    <FeatureCard title={section.cardTitle} bullets={section.bullets} />
                  </div>
                ) : null}
                <div className="col-span-7">
                  <h2 className={`${heading} text-[3.5rem]`}>{section.title}</h2>
                  <p className="pt-3 text-base text-white shadow-text">{section.copy}</p>
                  <p className="pt-6">
                    <a href={section.href} className={`no-underline hover:underline ${section.link}`}>
                      {section.label}
                    </a>
                  </p>
                </div>
                {section.flip ? null : (
                  <div className="col-span-5">
                    <FeatureCard title={section.cardTitle} bullets={section.bullets} />
                  </div>
                )}
              </div>
            </div>
          </section>
        ))}
      </main>
      <SiteFooter />
    </div>
  );
}
