import Link from "next/link";
import type { ReactNode } from "react";
import { dollars } from "@/lib/catering-api";
import type { CateringLine } from "@/lib/catering-jobs";
import { choiceProgress, choiceText } from "@/lib/choices";

const focus = "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C83803]";

type MenuRow = { id: string; quantity: string; name: string; detail: string; amount: string; section: string | null; notes: string[] };

/** Saved lines as the job and quote sheets show them (Sprint 2.4): a starred quantity follows guests; optional lines are not in the total. */
export function menuRows(lines: CateringLine[]): MenuRow[] {
  return lines.map((line) => {
    const follows = line.followsGuests ?? line.pricingMode === "per_person";
    const status = line.status ?? "included";
    return {
      id: line.id,
      quantity: `${line.quantity}${line.pricingMode === "per_person" && follows ? "*" : ""}`,
      name: line.name,
      detail: [
        line.pricingMode === "per_person" ? `Per person, serves ${line.servings ?? 1}` : "Fixed",
        `$${dollars(line.unitPriceCents)} each`,
        status === "optional" ? "optional" : status === "internal" ? "internal, kitchen only" : null,
      ].filter(Boolean).join(", "),
      amount: status === "included" ? `$${dollars(Math.round(line.quantity * line.unitPriceCents))}` : "not in total",
      section: line.section ?? null,
      notes: [
        // Sprint 5.3: the picks under the line, with "1 of 2 picked" while a group is unfinished.
        ...(line.choices ?? []).map((c) => (choiceProgress(c) ? `${choiceText(c)} (${choiceProgress(c)})` : choiceText(c))),
        line.clientNote ? `Client: ${line.clientNote}` : null,
        line.kitchenNote ? `Kitchen: ${line.kitchenNote}` : null,
      ].filter((n): n is string => !!n),
    };
  });
}

export function MenuLines({ lines }: { lines: MenuRow[] }) {
  if (lines.length === 0) return <p className="text-sm text-[var(--ink-soft)]">Nothing is on the menu yet.</p>;
  const sections = [...new Set(lines.map((line) => line.section))];
  return (
    <div className="flex flex-col gap-3">
      {sections.map((section) => (
        <div key={section ?? "(none)"}>
          {section ? <p className="pb-1 text-sm font-bold uppercase tracking-wide text-[var(--ink-soft)]">{section}</p> : null}
          <ul className="border-t border-[var(--line)]">
            {lines.filter((line) => line.section === section).map((line) => (
              <li key={line.id} className="flex gap-4 border-b border-[var(--line)] py-3">
                <span className="w-12 shrink-0 font-[var(--font-sora)] text-2xl font-extrabold leading-none text-[var(--ink)]">{line.quantity}</span>
                <span className="min-w-0 flex-1">
                  <span className="block font-semibold text-[var(--ink)]">{line.name}</span>
                  <span className="mt-1 block text-sm text-[var(--ink-soft)]">{line.detail}</span>
                  {line.notes.map((note) => <span key={note} className="block text-sm text-[var(--ink-soft)]">└ {note}</span>)}
                </span>
                <span className="shrink-0 font-semibold text-[var(--ink)]">{line.amount}</span>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </div>
  );
}

export function LedgerRows({
  rows,
}: {
  rows: { label: string; value: string; strong?: boolean; alert?: boolean }[];
}) {
  return (
    <dl>
      {rows.map((row) => (
        <div key={row.label} className="flex items-baseline justify-between gap-4 border-b border-[var(--line)] py-3">
          <dt className="text-[var(--ink-soft)]">{row.label}</dt>
          <dd className={row.strong
            ? `font-[var(--font-sora)] text-2xl font-extrabold leading-none ${row.alert ? "text-[#ff9473] [data-theme=light]_&:text-[#8C2703]" : "text-[var(--ink)]"}`
            : "font-semibold text-[var(--ink)]"}
          >
            {row.value}
          </dd>
        </div>
      ))}
    </dl>
  );
}

export function SheetHeading({ id, children }: { id?: string; children: ReactNode }) {
  return (
    <h2 id={id} className="font-[var(--font-sora)] text-xl font-bold leading-tight text-[var(--ink)]">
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
    <li className="border-b border-[var(--line)]">
      <Link href={href} className={`flex gap-4 py-4 no-underline transition-colors hover:bg-[var(--surface-hover)]/40 ${focus}`}>
        <span className="w-24 shrink-0 pt-0.5 font-[var(--font-sora)] text-xl font-extrabold leading-none text-[var(--ink)]">
          {when}
        </span>
        <span className={`min-w-0 flex-1 border-l-4 pl-3 ${tone}`}>
          <span className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
            <span className="font-semibold text-[var(--ink)]">{title}</span>
            <span className="text-sm font-semibold text-[var(--ink)]">{status}</span>
          </span>
          <span className="mt-1 flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 text-sm text-[var(--ink-soft)]">
            <span>{detail}</span>
            {aside ? <span className={asideClass}>{aside}</span> : null}
          </span>
        </span>
      </Link>
    </li>
  );
}
