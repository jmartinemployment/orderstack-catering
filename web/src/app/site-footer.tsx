import Link from "next/link";

const groups = [
  {
    label: "Guests",
    links: [
      { href: "/order", label: "Order now" },
      { href: "/quote", label: "Request a quote" },
    ],
  },
  {
    label: "Staff",
    links: [{ href: "/dashboard", label: "Dashboard" }],
  },
];

function Groups() {
  return (
    <>
      {groups.map((group) => (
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
      <p className="font-[var(--font-sora)] text-lg font-bold text-white shadow-text">OrderStack Catering</p>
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
        <div className="mt-5 flex flex-col items-center justify-center border-t border-white/5 py-5">
          <p className="px-5 text-center text-xs uppercase tracking-widest text-slate-500">OrderStack Catering</p>
        </div>
      </div>
      <div className="container mt-5 hidden flex-col justify-center pt-5 lg:flex">
        <div className="container my-5 grid grid-cols-12 gap-4 py-5">
          <div className="col-span-3">
            <Brand />
          </div>
          <div className="col-span-9">
            <div className="grid grid-cols-2 gap-4">
              <Groups />
            </div>
          </div>
        </div>
        <div className="mt-5 flex flex-col items-center justify-center border-t border-white/5 py-5">
          <p className="px-5 text-center text-xs uppercase tracking-widest text-slate-500">OrderStack Catering</p>
        </div>
      </div>
    </footer>
  );
}
