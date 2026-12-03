import Link from "next/link";
import { SiteFooter } from "@/app/site-footer";
import { SiteHeader } from "@/app/site-header";
import { SiteHero } from "@/app/site-hero";

export default function SignedOutPage() {
  return (
    <>
      <SiteHeader />
      <main>
        <SiteHero
          path="/signed-out"
          title="Signed out"
          summary="The staff session on this browser has ended."
          action={
            <Link href="/dashboard" className="btn btn-primary">
              Dashboard
            </Link>
          }
        />
      </main>
      <SiteFooter />
    </>
  );
}
