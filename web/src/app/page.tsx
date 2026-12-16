import Link from "next/link";
import { SiteFooter } from "@/app/site-footer";
import { SiteHeader } from "@/app/site-header";

const sections = [
  {
    title: "Order now",
    copy: "A guest picks from the catering menu and checks out. The kitchen sees a job. No account.",
    href: "/order",
    label: "Order now",
    ground: "bg-[#023059]",
    link: "text-[#C83803]",
    flip: false,
  },
  {
    title: "Request a quote",
    copy: "A short lead becomes a proposal. The guest accepts one version from a link. No account.",
    href: "/quote",
    label: "Request a quote",
    ground: "bg-[#024059]",
    link: "text-[#C83803]",
    flip: true,
  },
  {
    title: "One record",
    copy: "A phone order, a storefront checkout, and an accepted proposal become the same job.",
    href: "/order",
    label: "Order now",
    ground: "bg-[#025E73]",
    link: "text-[#0B162A]",
    flip: false,
  },
  {
    title: "Four clocks",
    copy: "Kitchen-ready, driver pickup, deliver-by, and serve-end stay on that job.",
    href: "/quote",
    label: "Request a quote",
    ground: "bg-[#8C4E2A]",
    link: "text-[#0B162A]",
    flip: true,
  },
  {
    title: "A link, not an account",
    copy: "The guest reviews one proposal version and accepts it. Staff open Dashboard.",
    href: "/dashboard",
    label: "Dashboard",
    ground: "bg-[#BF5934]",
    link: "text-[#0B162A]",
    flip: false,
  },
];

const heading = "font-black font-[var(--font-sora)] leading-[0.95] text-white shadow-text";

export default function Home() {
  return (
    <div className="geek-marketing">
      <SiteHeader />
      <main>
        <header className="min-h-screen w-full bg-[#0B162A] lg:hidden">
          <div className="container">
            <div className="grid min-h-screen grid-cols-1 place-items-center">
              <div className="col-span-1">
                <h1 className={`${heading} text-[9vw] sm:text-6xl md:text-7xl`}>
                  Catering for the week
                  <br />
                  <span className="text-[#C83803]">and the weekend</span>
                </h1>
                <p className="pt-3 text-xl text-white shadow-text">
                  Order trays from the menu, or ask for a quote on an event. No account.
                </p>
                <div className="pt-6">
                  <Link href="/order" className="btn btn-primary">
                    Order now
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </header>

        <header className="hidden min-h-screen bg-[#0B162A] lg:block">
          <div className="container min-h-screen">
            <div className="grid min-h-screen grid-cols-12 gap-x-4 place-items-center">
              <div className="col-span-7">
                <h1 className={`${heading} text-[4rem]`}>
                  Catering for the week
                  <br />
                  <span className="text-[#C83803]">and the weekend</span>
                </h1>
                <p className="pt-3 text-2xl text-white shadow-text">
                  Order trays from the menu, or ask for a quote on an event. No account.
                </p>
                <div className="pt-8">
                  <Link href="/order" className="btn btn-primary">
                    Order now
                  </Link>
                </div>
              </div>
              <div className="col-span-5" />
            </div>
          </div>
        </header>

        {sections.map((section) => (
          <section key={section.title}>
            <div className={`min-h-screen w-full py-5 text-white lg:hidden ${section.ground}`}>
              <div className="container">
                <h2 className={`${heading} text-[6vw] sm:text-4xl md:text-5xl`}>{section.title}</h2>
                <p className="pt-3 text-base text-white shadow-text">{section.copy}</p>
                <p className="pt-6">
                  <Link href={section.href} className={`no-underline hover:underline ${section.link}`}>
                    {section.label}
                  </Link>
                </p>
              </div>
            </div>
            <div className={`hidden min-h-screen py-5 text-white lg:block ${section.ground}`}>
              <div className="container grid min-h-screen grid-cols-12 gap-x-4 place-items-center">
                {section.flip ? <div className="col-span-5" /> : null}
                <div className="col-span-7">
                  <h2 className={`${heading} text-[3.5rem]`}>{section.title}</h2>
                  <p className="pt-3 text-base text-white shadow-text">{section.copy}</p>
                  <p className="pt-6">
                    <Link href={section.href} className={`no-underline hover:underline ${section.link}`}>
                      {section.label}
                    </Link>
                  </p>
                </div>
                {section.flip ? null : <div className="col-span-5" />}
              </div>
            </div>
          </section>
        ))}
      </main>
      <SiteFooter />
    </div>
  );
}
