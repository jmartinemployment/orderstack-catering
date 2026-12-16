"use client";

import Link from "next/link";
import { Suspense } from "react";
import { usePathname } from "next/navigation";
import {
  BarChart3,
  BookOpen,
  Building2,
  CalendarDays,
  ChefHat,
  ClipboardList,
  FileText,
  LayoutDashboard,
  Palette,
  Settings,
  ShoppingCart,
  Truck,
  UserCheck,
  Users,
  Warehouse,
} from "lucide-react";

const groups = [
  {
    label: null,
    links: [
      { href: "/dashboard", label: "Today", icon: LayoutDashboard },
      { href: "/calendar", label: "Calendar", icon: CalendarDays },
    ],
  },
  {
    label: "Book",
    links: [
      { href: "/jobs", label: "Jobs", icon: ClipboardList },
      { href: "/quotes", label: "Quotes", icon: FileText },
      { href: "/accounts", label: "Customers", icon: Users },
      { href: "/clients", label: "Client sign-ins", icon: UserCheck },
    ],
  },
  {
    label: "Service",
    links: [
      { href: "/kitchen", label: "Kitchen", icon: ChefHat },
      { href: "/drive", label: "Drive", icon: Truck },
    ],
  },
  {
    label: "Supply",
    links: [
      { href: "/suppliers", label: "Suppliers", icon: Warehouse },
      { href: "/purchasing", label: "Purchasing", icon: ShoppingCart },
    ],
  },
  {
    label: "House",
    links: [
      { href: "/menu", label: "Menu", icon: BookOpen },
      { href: "/portal-studio", label: "Portal Studio", icon: Palette },
      { href: "/reports", label: "Reports", icon: BarChart3 },
      { href: "/settings", label: "Settings", icon: Settings },
    ],
  },
  {
    label: "Platform",
    links: [
      { href: "/admin/portals", label: "All Portals", icon: Building2 },
    ],
  },
];

function selected(pathname: string | null, href: string): boolean {
  if (pathname === null) return false;
  if (href === "/dashboard") return pathname === "/dashboard" || pathname === "/staff";
  return pathname === href || pathname.startsWith(`${href}/`) || pathname === `/staff${href}` || pathname.startsWith(`/staff${href}/`);
}

function NavLinks({ pathname, allowed }: { pathname: string | null; allowed: ReadonlySet<string> }) {
  return (
    <nav className="flex flex-col gap-5 text-sm" aria-label="Staff navigation">
      {groups
        .map((group) => ({ ...group, links: group.links.filter((link) => allowed.has(link.href)) }))
        .filter((group) => group.links.length > 0)
        .map((group) => (
          <div key={group.label ?? "primary"} className="flex flex-col gap-1">
            {group.label ? (
              <p className="px-2 pb-1 text-[11px] font-bold uppercase tracking-wider text-white/50">{group.label}</p>
            ) : null}
            {group.links.map((link) => {
              const Icon = link.icon;
              const current = selected(pathname, link.href);
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  aria-current={current ? "page" : undefined}
                  className={`flex items-center gap-2.5 rounded-[4px] border-l-2 px-2.5 py-2 font-medium no-underline transition-colors ${
                    current
                      ? "border-[#C83803] bg-[#023059] font-semibold text-white"
                      : "border-transparent text-white/80 hover:bg-[#132340] hover:text-white"
                  }`}
                >
                  <Icon className="h-4 w-4 shrink-0" aria-hidden />
                  <span>{link.label}</span>
                </Link>
              );
            })}
          </div>
        ))}
    </nav>
  );
}

function StaffNavInner({ allowed }: { allowed: ReadonlySet<string> }) {
  return <NavLinks pathname={usePathname()} allowed={allowed} />;
}

export function StaffNav({ allowed }: { allowed: string[] }) {
  const set = new Set(allowed);
  return (
    <Suspense fallback={<NavLinks pathname={null} allowed={set} />}>
      <StaffNavInner allowed={set} />
    </Suspense>
  );
}
