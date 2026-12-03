import Link from "next/link";
import { SiteFooter } from "@/app/site-footer";
import { SiteHeader } from "@/app/site-header";

const doors = [
  {
    href: "/order",
    title: "Order now",
    copy: "A guest picks from the catering menu and checks out. The kitchen sees a job. No account.",
  },
  {
    href: "/quote",
    title: "Request a quote",
    copy: "A short lead becomes a proposal. The guest accepts one version from a link. No account.",
  },
];

export default function Home() {
  return (
    <>
      <SiteHeader />
      <main>
        <section className="flex min-h-[calc(100dvh-4rem)] items-center bg-[#0B162A] px-6 py-16">
          <div className="mx-auto w-full max-w-5xl">
            <h1 className="font-sora text-5xl font-black leading-[0.95] text-white shadow-text sm:text-7xl">
              Catering for the week
              <br />
              <span className="text-[#C83803]">and the weekend</span>
            </h1>
            <p className="max-w-xl pt-4 text-xl text-white shadow-text">
              Order trays from the menu, or ask for a quote on an event. No account.
            </p>
            <div className="flex flex-col gap-3 pt-8 sm:flex-row">
              <Link
                href="/order"
                className="inline-flex h-12 items-center justify-center rounded bg-[#C83803] px-5 font-medium text-white hover:bg-[#8C4E2A]"
              >
                Order now
              </Link>
              <Link
                href="/quote"
                className="inline-flex h-12 items-center justify-center rounded border border-white px-5 font-medium text-white"
              >
                Request a quote
              </Link>
            </div>
          </div>
        </section>
        <section className="bg-[#023059] px-6 py-24">
          <div className="mx-auto grid w-full max-w-5xl gap-12 md:grid-cols-2">
            {doors.map((door) => (
              <div key={door.href}>
                <h2 className="font-sora text-4xl font-black leading-[0.95] text-white shadow-text sm:text-5xl">
                  {door.title}
                </h2>
                <p className="mt-4 max-w-md text-lg text-white shadow-text">{door.copy}</p>
                <Link href={door.href} className="mt-6 inline-block font-bold text-white no-underline hover:text-[#C83803]">
                  {door.title}
                </Link>
              </div>
            ))}
          </div>
        </section>
        <section className="bg-white px-6 py-24 text-black">
          <div className="mx-auto grid w-full max-w-5xl gap-10 md:grid-cols-3">
            <div>
              <h2 className="font-sora text-2xl font-bold">One record</h2>
              <p className="mt-3 leading-7">A phone order, a storefront checkout, and an accepted proposal become the same job.</p>
            </div>
            <div>
              <h2 className="font-sora text-2xl font-bold">Four clocks</h2>
              <p className="mt-3 leading-7">Kitchen-ready, driver pickup, deliver-by, and serve-end stay on that job.</p>
            </div>
            <div>
              <h2 className="font-sora text-2xl font-bold">A link, not an account</h2>
              <p className="mt-3 leading-7">The guest reviews one proposal version and accepts it. Staff open Dashboard.</p>
            </div>
          </div>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
