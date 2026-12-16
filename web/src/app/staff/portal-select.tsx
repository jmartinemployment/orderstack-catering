"use client";

import { chooseBusiness } from "@/app/staff/businesses/actions";

/** Auto-submitting portal selector (no separate Switch button). */
export function PortalSelect({
  businesses,
  active,
}: {
  businesses: { id: string; name: string }[];
  active: string | null;
}) {
  return (
    <form action={chooseBusiness} className="flex flex-col gap-1 text-sm text-white">
      <label className="flex flex-col gap-1">
        <span className="text-xs font-semibold uppercase tracking-wide text-white/60">Active Portal</span>
        <select
          name="businessId"
          defaultValue={active ?? ""}
          onChange={(event) => event.currentTarget.form?.requestSubmit()}
          className="h-9 rounded-[4px] border border-white/20 bg-[#132340] px-2.5 text-sm font-semibold text-white"
        >
          {active ? null : <option value="">Choose a portal</option>}
          {businesses.map((b) => (
            <option key={b.id} value={b.id.toLowerCase()}>
              {b.name}
            </option>
          ))}
        </select>
      </label>
      <noscript>
        <button type="submit" className="w-fit text-xs underline">Switch</button>
      </noscript>
    </form>
  );
}
