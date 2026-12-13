"use client";

import { useState } from "react";
import { deleteSpecialMenuForm, saveSpecialMenuForm } from "@/app/staff/settings/actions";
import type { SpecialMenu, SpecialMenuWrite } from "@/lib/catering-api";
import { formatDay } from "@/lib/local-time";

const field = "h-10 rounded border border-black/10 px-2";
const hm = (value: string | null | undefined) => (value ? value.slice(0, 5) : "");
const hms = (value: string) => (value ? `${value}:00` : null);

/** One special menu's form: new, or editing a saved one. */
function MenuForm({ locationId, menu, items, onCancel }: {
  locationId: string;
  menu: SpecialMenu | null;
  items: { id: string; name: string }[];
  onCancel?: () => void;
}) {
  const [name, setName] = useState(menu?.name ?? "");
  const [slug, setSlug] = useState(menu?.slug ?? "");
  const [startsOn, setStartsOn] = useState(menu?.startsOn ?? "");
  const [endsOn, setEndsOn] = useState(menu?.endsOn ?? "");
  const [mode, setMode] = useState<"add" | "replace">(menu?.mode ?? "add");
  const [chosen, setChosen] = useState<string[]>(menu?.itemIds ?? []);
  const [opensAt, setOpensAt] = useState(hm(menu?.overrides.opensAt));
  const [closesAt, setClosesAt] = useState(hm(menu?.overrides.closesAt));
  const [leadHours, setLeadHours] = useState(menu?.overrides.leadHours == null ? "" : String(menu.overrides.leadHours));
  const [perSlot, setPerSlot] = useState(menu?.overrides.capacityPerSlot == null ? "" : String(menu.overrides.capacityPerSlot));

  const write: SpecialMenuWrite = {
    id: menu?.id ?? null,
    locationId,
    name: name.trim(),
    slug: slug.trim().toLowerCase(),
    startsOn,
    endsOn,
    mode,
    itemIds: chosen,
    overrides: {
      opensAt: hms(opensAt),
      closesAt: hms(closesAt),
      leadHours: leadHours === "" ? null : Math.max(0, Math.round(Number(leadHours) || 0)),
      capacityKind: perSlot === "" ? null : "orders",
      capacityPerSlot: perSlot === "" ? null : Math.max(1, Math.round(Number(perSlot) || 1)),
    },
  };

  return (
    <form action={saveSpecialMenuForm} className="grid gap-3 rounded border border-black/10 p-3 text-sm">
      <input type="hidden" name="menu" value={JSON.stringify(write)} />
      <input type="hidden" name="version" value={menu?.version ?? ""} />
      <div className="grid gap-2 sm:grid-cols-2">
        <label className="grid gap-1">Name<input value={name} required maxLength={80} placeholder="Holiday menu" onChange={(e) => setName(e.target.value)} className={field} /></label>
        <label className="grid gap-1">Link: /order?menu=
          <input value={slug} required maxLength={42} pattern="[a-z0-9][a-z0-9-]*[a-z0-9]" placeholder="holiday-2026" onChange={(e) => setSlug(e.target.value.toLowerCase())} className={field} />
        </label>
        <label className="grid gap-1">First day<input type="date" value={startsOn} required onChange={(e) => setStartsOn(e.target.value)} className={field} /></label>
        <label className="grid gap-1">Last day<input type="date" value={endsOn} required min={startsOn || undefined} onChange={(e) => setEndsOn(e.target.value)} className={field} /></label>
      </div>
      <fieldset className="flex flex-wrap gap-4">
        <legend className="mb-1 font-semibold">On its days, the storefront</legend>
        <label className="flex items-center gap-2"><input type="radio" checked={mode === "add"} onChange={() => setMode("add")} /> adds these items to the menu</label>
        <label className="flex items-center gap-2"><input type="radio" checked={mode === "replace"} onChange={() => setMode("replace")} /> shows only these items</label>
      </fieldset>
      <fieldset className="grid gap-1">
        <legend className="mb-1 font-semibold">Items</legend>
        <div className="grid gap-1 sm:grid-cols-3">
          {items.map((item) => (
            <label key={item.id} className="flex items-center gap-2">
              <input type="checkbox" checked={chosen.includes(item.id)}
                onChange={(e) => setChosen(e.target.checked ? [...chosen, item.id] : chosen.filter((id) => id !== item.id))} />
              {item.name}
            </label>
          ))}
        </div>
        <span className="text-xs">An item kept off the default storefront can still be on a special menu.</span>
      </fieldset>
      <fieldset className="grid gap-2 sm:grid-cols-4">
        <legend className="mb-1 font-semibold">On its days (empty keeps the location&apos;s own)</legend>
        <label className="grid gap-1">First slot<input type="time" value={opensAt} onChange={(e) => setOpensAt(e.target.value)} className={field} /></label>
        <label className="grid gap-1">Last slot<input type="time" value={closesAt} onChange={(e) => setClosesAt(e.target.value)} className={field} /></label>
        <label className="grid gap-1">Notice, hours<input type="number" min={0} max={1440} value={leadHours} onChange={(e) => setLeadHours(e.target.value)} className={field} /></label>
        <label className="grid gap-1">Orders per slot<input type="number" min={1} value={perSlot} onChange={(e) => setPerSlot(e.target.value)} className={field} /></label>
      </fieldset>
      <div className="flex gap-3">
        <button type="submit" className="btn btn-primary">{menu ? "Save special menu" : "Add special menu"}</button>
        {onCancel ? <button type="button" onClick={onCancel} className="font-semibold">Cancel</button> : null}
      </div>
    </form>
  );
}

/**
 * Settings › Special menus (Sprint 5.8), per location: each with its own dates and link, adding to or replacing the default menu on
 * those days, and what it overrides (slot hours, notice, orders per slot).
 */
export function SpecialMenus({ locationId, menus, items }: {
  locationId: string;
  menus: SpecialMenu[];
  items: { id: string; name: string }[];
}) {
  const [editing, setEditing] = useState<string | null>(null);
  const [adding, setAdding] = useState(false);
  const names = new Map(items.map((i) => [i.id, i.name]));
  return (
    <div className="grid gap-3">
      {menus.length === 0 ? <p className="text-sm">No special menu. Add one for a holiday or a season, with its own link.</p> : null}
      <ul className="grid gap-2">
        {menus.map((menu) => (
          <li key={menu.id} className="grid gap-2">
            {editing === menu.id ? (
              <MenuForm locationId={locationId} menu={menu} items={items} onCancel={() => setEditing(null)} />
            ) : (
              <div className="flex flex-wrap items-start justify-between gap-2 rounded border border-black/10 p-3 text-sm">
                <div>
                  <p className="font-semibold">{menu.name} · /order?menu={menu.slug}</p>
                  <p>{formatDay(menu.startsOn)} to {formatDay(menu.endsOn)} · {menu.mode === "add" ? "adds to the menu" : "replaces the menu"}</p>
                  <p>{menu.itemIds.map((id) => names.get(id) ?? "an item no longer on the menu").join(", ")}</p>
                </div>
                <div className="flex gap-2">
                  <button type="button" className="font-semibold" onClick={() => setEditing(menu.id)}>Edit</button>
                  <form action={deleteSpecialMenuForm}>
                    <input type="hidden" name="id" value={menu.id} />
                    <button type="submit" className="font-semibold text-[#8C2703]">Delete</button>
                  </form>
                </div>
              </div>
            )}
          </li>
        ))}
      </ul>
      {adding ? (
        <MenuForm locationId={locationId} menu={null} items={items} onCancel={() => setAdding(false)} />
      ) : (
        <button type="button" className="w-fit text-sm font-semibold" onClick={() => setAdding(true)}>+ Add special menu</button>
      )}
    </div>
  );
}
