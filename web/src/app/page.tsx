import Link from "next/link";
import { SiteHeader } from "@/app/site-header";

export default function Home() {
  return (
    <>
      <SiteHeader />
      <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col justify-center gap-8 px-6 py-16">
        <p className="text-sm font-medium tracking-wide text-zinc-500">OrderStack Catering</p>
        <h1 className="text-4xl font-semibold tracking-tight">Catering from this restaurant</h1>
        <p className="max-w-xl text-lg leading-8 text-zinc-600">
          Order from the menu, or ask for a quote. Both open in a later stage.
        </p>
        <div className="flex flex-col gap-3 sm:flex-row">
          <Link
            href="/order"
            className="inline-flex h-12 items-center justify-center rounded bg-[#C83803] px-5 text-white hover:bg-[#8C4E2A]"
          >
            Order now
          </Link>
          <Link
            href="/quote"
            className="inline-flex h-12 items-center justify-center rounded border border-black/10 px-5 text-black"
          >
            Request a quote
          </Link>
        </div>
      </main>
    </>
  );
}
