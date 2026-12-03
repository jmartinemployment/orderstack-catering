import Link from "next/link";
import { SiteFooter } from "@/app/site-footer";
import { SiteHeader } from "@/app/site-header";

export default function SignedOutPage() {
  return (
    <>
      <SiteHeader />
      <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-4 px-6 py-16">
        <h1 className="text-3xl font-semibold tracking-tight">Signed out</h1>
        <p className="text-lg leading-8 text-zinc-600">The staff session on this browser has ended.</p>
        <Link href="/dashboard" className="text-base font-bold text-black hover:text-[#8C2703]">
          Dashboard
        </Link>
      </main>
      <SiteFooter />
    </>
  );
}
