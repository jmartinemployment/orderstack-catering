import Link from "next/link";
import type { ReactNode } from "react";

const focus = "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C83803]";

export function SheetHeading({ id, children }: { id?: string; children: ReactNode }) {
  return (
    <h2 id={id} className="font-[var(--font-sora)] text-2xl font-black leading-[0.95] text-[#0B162A]">
      {children}
    </h2>
  );
}

export function BookRow({
  href,
  when,
  title,
  detail,
  status,
  tone,
  aside,
  asideClass,
}: {
  href: string;
  when: string;
  title: string;
  detail: string;
  status: string;
  tone: string;
  aside?: string;
  asideClass?: string;
}) {
  return (
    <li className="border-b border-black/10">
      <Link href={href} className={`flex gap-4 py-4 no-underline ${focus}`}>
        <span className="w-24 shrink-0 pt-0.5 font-[var(--font-sora)] text-2xl font-black leading-none text-[#0B162A]">
          {when}
        </span>
        <span className={`min-w-0 flex-1 border-l-4 pl-3 ${tone}`}>
          <span className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
            <span className="font-semibold text-[#0B162A]">{title}</span>
            <span className="text-sm font-semibold text-[#0B162A]">{status}</span>
          </span>
          <span className="mt-1 flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 text-sm">
            <span>{detail}</span>
            {aside ? <span className={asideClass}>{aside}</span> : null}
          </span>
        </span>
      </Link>
    </li>
  );
}
