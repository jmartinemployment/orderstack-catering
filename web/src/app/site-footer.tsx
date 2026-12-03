import Image from "next/image";
import Link from "next/link";
import { siteNav } from "@/app/site-nav";

function Groups() {
  return (
    <>
      {siteNav.map((group) => (
        <div key={group.label} className="pb-4">
          <h2 className="text-base font-bold uppercase text-white shadow-text">{group.label}</h2>
          <ul>
            {group.links.map((link) => (
              <li key={link.href} className="py-1">
                <Link href={link.href} className="text-sm font-bold text-white no-underline hover:text-white">
                  {link.label}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </>
  );
}

function Brand() {
  return (
    <>
      <Link href="/" className="py-5">
        <Image
          src="/images/GeekAtYourSpotWhite.svg"
          alt="Geek @ Your Spot LLC"
          width={116}
          height={48}
        />
      </Link>
      <p className="py-5 text-base text-white shadow-text">Tray orders through the week. Quoted events on the weekend.</p>
    </>
  );
}

export function SiteFooter() {
  return (
    <footer className="bg-[#0B162A] pt-5">
      <div className="container mt-5 flex flex-col justify-center pt-5 lg:hidden">
        <div className="my-5 grid grid-cols-1 gap-8 py-5">
          <div>
            <Brand />
          </div>
          <div>
            <Groups />
          </div>
        </div>
        <div className="mt-5 border-t border-white/5 py-5" />
      </div>
      <div className="container mt-5 hidden flex-col justify-center pt-5 lg:flex">
        <div className="container my-5 grid grid-cols-12 gap-4 py-5">
          <div className="col-span-3">
            <Brand />
          </div>
          <div className="col-span-9">
            <div className="grid grid-cols-3 gap-4">
              <Groups />
            </div>
          </div>
        </div>
        <div className="mt-5 border-t border-white/5 py-5" />
      </div>
    </footer>
  );
}
