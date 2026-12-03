import Link from "next/link";

const links = [
  { href: "/order", label: "Order now" },
  { href: "/quote", label: "Request a quote" },
  { href: "/dashboard", label: "Dashboard" },
];

export function SiteFooter() {
  return (
    <footer className="bg-[#0B162A] px-6 py-10 text-white">
      <div className="mx-auto flex w-full max-w-5xl flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="font-sora text-lg font-bold shadow-text">OrderStack Catering</p>
          <p className="mt-2 max-w-sm text-sm shadow-text">Tray orders through the week. Quoted events on the weekend.</p>
        </div>
        <ul className="flex list-none flex-col gap-2 p-0">
          {links.map((link) => (
            <li key={link.href}>
              <Link href={link.href} className="text-sm font-bold text-white no-underline hover:text-[#C83803]">
                {link.label}
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </footer>
  );
}
