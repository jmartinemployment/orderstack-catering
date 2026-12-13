"use client";

import { useEffect, useMemo, useRef, useState, type KeyboardEvent } from "react";
import type { CateringDeliveryZone, CateringItem } from "@/lib/catering-api";
import type { CateringLine, LineStatus } from "@/lib/catering-jobs";
import { choiceProgress, choicesFor, choiceText, choosePrompt, priceChange, type ChoiceGroup, type LineChoice, type LinePick } from "@/lib/choices";

const field = "h-10 rounded border border-black/10 px-2 dark:border-white/15";

interface Line {
  key: string;
  itemId: string;
  name: string;
  pricingMode: "per_person" | "fixed";
  servings: number | null;
  /** The quantity someone typed; null while a per-person line follows the guest count. */
  typedQuantity: number | null;
  /** The menu (or saved) price, and a reprice when someone changed it. */
  basePriceCents: number;
  repriceCents: number | null;
  status: LineStatus;
  section: string | null;
  clientNote: string;
  kitchenNote: string;
  /** Sprint 4.2: the Geek-Accounting tax rate (percent) the line was saved with; null for a line not saved yet. */
  taxRate: number | null;
  /** Sprint 5.3: the item's choice groups, the picks, and the choices as the line was saved (null for a new line). */
  groups: ChoiceGroup[];
  picks: LinePick[];
  saved: LineChoice[] | null;
  /** True once someone changes a saved line's picks; a new line always sends them. */
  picksChanged: boolean;
}

const cents = (value: number) => `$${(value / 100).toFixed(2)}`;
const follows = (line: Line) => line.pricingMode === "per_person" && line.typedQuantity === null;
const quantityOf = (line: Line, guests: number) =>
  follows(line) ? Math.ceil(Math.max(guests, 1) / Math.max(line.servings ?? 1, 1)) : (line.typedQuantity ?? 1);
/** The line's choices as they stand: the saved ones until someone changes the picks. */
const choicesOf = (line: Line): LineChoice[] => (line.saved && !line.picksChanged ? line.saved : choicesFor(line.groups, line.picks));
/** A saved price already holds its saved picks' changes; new picks move it by the difference. */
const priceOf = (line: Line) => line.repriceCents ?? line.basePriceCents + priceChange(choicesOf(line)) - priceChange(line.saved ?? []);

let counter = 0;
const nextKey = () => `line-${++counter}`;

function fromSaved(line: CateringLine, groups: ChoiceGroup[]): Line {
  const followsGuests = line.followsGuests ?? line.pricingMode === "per_person";
  return {
    key: nextKey(),
    itemId: line.cateringItemId,
    name: line.name,
    pricingMode: line.pricingMode,
    servings: line.servings,
    typedQuantity: followsGuests ? null : line.quantity,
    basePriceCents: line.unitPriceCents,
    repriceCents: null,
    status: line.status ?? "included",
    section: line.section ?? null,
    clientNote: line.clientNote ?? "",
    kitchenNote: line.kitchenNote ?? "",
    taxRate: line.taxId ? line.taxRate ?? 0 : 0,
    groups,
    picks: (line.choices ?? []).map((c) => ({ groupId: c.groupId, optionIds: c.picks.map((p) => p.id) })),
    saved: line.choices ?? [],
    picksChanged: false,
  };
}

function fromItem(item: CateringItem, section: string | null): Line {
  return {
    key: nextKey(),
    itemId: item.id,
    name: item.name,
    pricingMode: item.pricingMode,
    servings: item.servings,
    typedQuantity: item.pricingMode === "fixed" ? Math.max(item.minQty ?? 1, 1) : null,
    basePriceCents: item.unitPriceCents,
    repriceCents: null,
    status: "included",
    section,
    clientNote: "",
    kitchenNote: "",
    taxRate: null,
    groups: item.choiceGroups ?? [],
    picks: [],
    saved: null,
    picksChanged: false,
  };
}

/**
 * The line editor (Sprint 2.4), for /jobs/new and quotes. Search adds an item (Enter adds the top match); a per-person line's quantity
 * follows the guest count (marked *) until someone types one. Each line opens a panel for quantity, price, notes, status and section.
 * Sections are optional, with drag handles; Move up and Move down do the same from the keyboard, and Delete removes a focused line.
 * The lines go to the server as one JSON field, "lines".
 */
export function LineEditor({
  items,
  selected,
  initialGuests,
  zones,
}: {
  items: CateringItem[];
  selected?: CateringLine[];
  initialGuests: number;
  zones?: CateringDeliveryZone[];
}) {
  const root = useRef<HTMLDivElement>(null);
  const [lines, setLines] = useState<Line[]>(() =>
    (selected ?? []).map((line) => fromSaved(line, items.find((item) => item.id === line.cateringItemId)?.choiceGroups ?? [])));
  const [extraSections, setExtraSections] = useState<string[]>([]);
  const [guests, setGuests] = useState(initialGuests);
  const [zoneId, setZoneId] = useState<string | null>(null);
  const [pickup, setPickup] = useState(false);
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("");
  const [open, setOpen] = useState<string | null>(null);
  const [newSection, setNewSection] = useState<string | null>(null);
  const [dragging, setDragging] = useState<string | null>(null);

  // The guest count, service and zone are fields elsewhere on the same form; follow them as they change.
  useEffect(() => {
    const form = root.current?.closest("form");
    if (!form) return;
    const read = () => {
      const data = new FormData(form);
      const count = Number(data.get("guestCount"));
      if (Number.isInteger(count) && count > 0) setGuests(count);
      setZoneId(String(data.get("deliveryZoneId") ?? "") || null);
      setPickup(String(data.get("serviceStyle") ?? "") === "pickup");
    };
    read();
    form.addEventListener("input", read);
    form.addEventListener("change", read);
    return () => {
      form.removeEventListener("input", read);
      form.removeEventListener("change", read);
    };
  }, []);

  const onLines = new Set(lines.map((line) => line.itemId));
  const categories = useMemo(
    () => [...new Set(items.map((item) => item.category).filter((c): c is string => !!c))].sort(),
    [items],
  );
  const q = query.trim().toLowerCase();
  const matches = items
    .filter((item) => item.active !== false && !onLines.has(item.id))
    .filter((item) => !category || item.category === category)
    .filter((item) => !q || item.name.toLowerCase().includes(q) || (item.category ?? "").toLowerCase().includes(q))
    .slice(0, 8);

  const sections = [...new Set([...lines.map((line) => line.section).filter((s): s is string => !!s), ...extraSections])];
  const lastSection = sections.at(-1) ?? null;

  const add = (item: CateringItem) => {
    setLines((current) => [...current, fromItem(item, lastSection)]);
    setQuery("");
  };
  const change = (key: string, patch: Partial<Line>) =>
    setLines((current) => current.map((line) => (line.key === key ? { ...line, ...patch } : line)));
  const remove = (key: string) => {
    setLines((current) => current.filter((line) => line.key !== key));
    if (open === key) setOpen(null);
  };
  /** Moves a line one place up or down within the order the editor shows (unsectioned first, then each section). */
  const move = (key: string, step: -1 | 1) =>
    setLines((current) => {
      const ordered = order(current, sections);
      const at = ordered.findIndex((line) => line.key === key);
      const to = at + step;
      if (at < 0 || to < 0 || to >= ordered.length) return current;
      const next = [...ordered];
      const [line] = next.splice(at, 1);
      next.splice(to, 0, { ...line, section: ordered[to].section });
      return next;
    });
  /** A drop puts the dragged line before <paramref name="beforeKey"/> (or at the end of <paramref name="section"/>). */
  const drop = (section: string | null, beforeKey: string | null) => {
    if (!dragging) return;
    setLines((current) => {
      const line = current.find((l) => l.key === dragging);
      if (!line) return current;
      const rest = current.filter((l) => l.key !== dragging);
      const moved = { ...line, section };
      const at = beforeKey ? rest.findIndex((l) => l.key === beforeKey) : -1;
      if (at >= 0) rest.splice(at, 0, moved);
      else rest.push(moved);
      return rest;
    });
    setDragging(null);
  };

  const subtotal = lines.reduce((sum, line) => (line.status === "included" ? sum + quantityOf(line, guests) * priceOf(line) : sum), 0);
  const zone = zones?.find((z) => z.id === zoneId);
  const delivery = !pickup && zone ? zone.feeCents : 0;
  // Sprint 4.2: a saved line carries its Geek-Accounting tax; a new line takes its category's tax when it is saved.
  const included = lines.filter((line) => line.status === "included");
  const tax = included.reduce((sum, line) => sum + (line.taxRate ? Math.round((quantityOf(line, guests) * priceOf(line) * line.taxRate) / 100) : 0), 0);
  const unsavedTax = included.some((line) => line.taxRate === null);
  const total = subtotal + delivery + tax;
  const perGuest = guests > 0 ? Math.round(total / guests) : total;

  const payload = JSON.stringify(
    order(lines, sections).map((line) => ({
      cateringItemId: line.itemId,
      quantity: follows(line) ? null : quantityOf(line, guests),
      unitPriceCents: line.repriceCents,
      status: line.status,
      section: line.section,
      clientNote: line.clientNote.trim() || null,
      kitchenNote: line.kitchenNote.trim() || null,
      // Sprint 5.3: null keeps a saved line's picks.
      choices: line.saved && !line.picksChanged ? null : line.picks,
    })),
  );

  // Tell the rest of the form the lines changed (the phone order's warnings follow them, Sprint 2.6).
  useEffect(() => {
    root.current?.dispatchEvent(new Event("change", { bubbles: true }));
  }, [payload]);

  const searchKey = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key !== "Enter") return;
    event.preventDefault(); // Enter adds the top match; it never submits the form.
    if (matches[0]) add(matches[0]);
  };
  const rowKey = (event: KeyboardEvent<HTMLLIElement>, key: string) => {
    if (event.target !== event.currentTarget) return;
    if (event.key === "Delete" || event.key === "Backspace") {
      event.preventDefault();
      remove(key);
    } else if (event.key === "Enter") {
      event.preventDefault();
      setOpen(open === key ? null : key);
    }
  };

  const groups: { section: string | null; lines: Line[] }[] = [
    { section: null, lines: lines.filter((line) => !line.section) },
    ...sections.map((section) => ({ section, lines: lines.filter((line) => line.section === section) })),
  ];

  return (
    <div ref={root} className="grid gap-3 rounded border border-black/10 p-3 dark:border-white/15 sm:col-span-2">
      <input type="hidden" name="lines" value={payload} />
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <p className="text-sm font-bold uppercase tracking-wide">Menu</p>
        <p className="text-sm">Guests {guests} · per guest {cents(perGuest)}</p>
      </div>
      <div className="flex flex-wrap items-end gap-2">
        <label className="grid gap-1 text-sm">
          <span className="sr-only">Search items</span>
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            onKeyDown={searchKey}
            placeholder="Search items…"
            aria-describedby="line-search-help"
            className={`${field} w-64`}
          />
        </label>
        <label className="grid gap-1 text-sm">
          <span className="sr-only">Category</span>
          <select value={category} onChange={(event) => setCategory(event.target.value)} className={field}>
            <option value="">All categories</option>
            {categories.map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
        </label>
        {newSection === null ? (
          <button type="button" onClick={() => setNewSection("")} className="btn ml-auto border border-black/15 bg-white text-[#0B162A]">+ Section</button>
        ) : (
          <span className="ml-auto flex items-end gap-2">
            <input
              autoFocus
              value={newSection}
              maxLength={80}
              placeholder="Lunch drop · 11:30"
              aria-label="Section name"
              onChange={(event) => setNewSection(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Enter") {
                  event.preventDefault();
                  const name = newSection.trim();
                  if (name && !sections.includes(name)) setExtraSections((s) => [...s, name]);
                  setNewSection(null);
                } else if (event.key === "Escape") setNewSection(null);
              }}
              className={field}
            />
            <span className="text-xs">Enter adds it</span>
          </span>
        )}
      </div>
      <p id="line-search-help" className="text-xs">Enter adds the top match. A starred quantity follows the guest count; typing one fixes it.</p>
      {q || category ? (
        <ul className="flex flex-wrap gap-2" aria-label="Matching items">
          {matches.length === 0 ? <li className="text-sm">No item matches.</li> : null}
          {matches.map((item) => (
            <li key={item.id}>
              <button type="button" onClick={() => add(item)} className="rounded border border-black/15 px-2 py-1 text-sm">
                + {item.name} · {cents(item.unitPriceCents)}
              </button>
            </li>
          ))}
        </ul>
      ) : null}

      {groups.map((group) =>
        group.section === null && group.lines.length === 0 && sections.length > 0 ? null : (
          <section
            key={group.section ?? "(none)"}
            onDragOver={(event) => event.preventDefault()}
            onDrop={() => drop(group.section, null)}
            className="grid gap-1"
          >
            {group.section ? <h3 className="border-b border-black/10 pt-2 text-sm font-bold">{group.section}</h3> : null}
            {group.lines.length === 0 ? (
              <p className="text-xs">{group.section ? "Drag a line here, or choose this section in a line's panel." : "No items yet. Search to add one."}</p>
            ) : null}
            <ul className="grid gap-1">
              {group.lines.map((line) => {
                const quantity = quantityOf(line, guests);
                const inTotal = line.status === "included";
                return (
                  <li
                    key={line.key}
                    tabIndex={0}
                    draggable
                    onDragStart={() => setDragging(line.key)}
                    onDragOver={(event) => event.preventDefault()}
                    onDrop={(event) => {
                      event.stopPropagation();
                      drop(group.section, line.key);
                    }}
                    onKeyDown={(event) => rowKey(event, line.key)}
                    aria-label={`${line.name}, quantity ${quantity}. Enter opens it, Delete removes it.`}
                    className="rounded border border-transparent px-1 py-1 text-sm focus:border-black/30 focus:outline-none"
                  >
                    <div className="grid grid-cols-[auto_1fr_auto_auto_auto_auto] items-center gap-2">
                      <span aria-hidden className="cursor-grab select-none text-black/40">⋮⋮</span>
                      <span>
                        <span className="font-semibold">{line.name}</span>
                        <span className="block text-xs">
                          {line.pricingMode === "per_person" ? `per person · serves ${line.servings ?? 1}` : "fixed"}
                          {line.status !== "included" ? ` · ${line.status}` : ""}
                          {line.repriceCents !== null ? " · repriced" : ""}
                        </span>
                      </span>
                      <span className="tabular-nums" title={follows(line) ? "Follows the guest count" : "Typed"}>{quantity}{follows(line) ? "*" : ""}</span>
                      <span className="tabular-nums">{cents(priceOf(line))}</span>
                      <span className="w-24 text-right tabular-nums">{inTotal ? cents(quantity * priceOf(line)) : "not in total"}</span>
                      <button type="button" onClick={() => setOpen(open === line.key ? null : line.key)} aria-expanded={open === line.key} aria-label={`Edit ${line.name}`} className="px-2">✎</button>
                    </div>
                    {choicesOf(line).map((choice) => (
                      <p key={choice.groupId} className="pl-6 text-xs">
                        └ {choiceText(choice)}
                        {choiceProgress(choice) ? <strong className="ml-2 text-[#8a4b00] dark:text-amber-300">⚠ {choiceProgress(choice)}</strong> : null}
                      </p>
                    ))}
                    {line.kitchenNote.trim() ? <p className="pl-6 text-xs">└ Kitchen: {line.kitchenNote}</p> : null}
                    {line.clientNote.trim() ? <p className="pl-6 text-xs">└ Client: {line.clientNote}</p> : null}
                    {open === line.key ? (
                      <LinePanel
                        line={line}
                        quantity={quantity}
                        sections={sections}
                        onChange={(patch) => change(line.key, patch)}
                        onMove={(step) => move(line.key, step)}
                        onRemove={() => remove(line.key)}
                      />
                    ) : null}
                  </li>
                );
              })}
            </ul>
          </section>
        ),
      )}

      <div className="border-t border-black/10 pt-2 text-sm">
        <p>
          Subtotal {cents(subtotal)} · Delivery {cents(delivery)} · Tax {cents(tax)}{unsavedTax ? " so far; Geek-Accounting tax on new lines is added when saved" : ""}
        </p>
        <p className="font-semibold">Total {cents(total)}</p>
      </div>
    </div>
  );
}

/** Unsectioned lines first, then each section in order: the order the editor shows and the server saves. */
function order(lines: Line[], sections: string[]): Line[] {
  return [...lines.filter((line) => !line.section), ...sections.flatMap((s) => lines.filter((line) => line.section === s))];
}

function LinePanel({
  line,
  quantity,
  sections,
  onChange,
  onMove,
  onRemove,
}: {
  line: Line;
  quantity: number;
  sections: string[];
  onChange: (patch: Partial<Line>) => void;
  onMove: (step: -1 | 1) => void;
  onRemove: () => void;
}) {
  return (
    <div className="mt-2 grid gap-2 rounded bg-black/[0.03] p-3 sm:grid-cols-2">
      {line.groups.map((group) => {
        const ids = line.picks.find((p) => p.groupId === group.id)?.optionIds ?? [];
        const pick = (optionId: string, on: boolean) => {
          const next = on ? [...ids, optionId] : ids.filter((id) => id !== optionId);
          onChange({
            picks: [...line.picks.filter((p) => p.groupId !== group.id), { groupId: group.id, optionIds: next }],
            picksChanged: true,
          });
        };
        return (
          <fieldset key={group.id} className="grid gap-1 sm:col-span-2">
            <legend className="font-semibold">{group.name}, {choosePrompt(group).toLowerCase()} · {ids.length} of {group.min || group.max} picked</legend>
            <div className="flex flex-wrap gap-3">
              {group.options.map((option) => (
                <label key={option.id} className="flex items-center gap-2">
                  <input type="checkbox" checked={ids.includes(option.id)} disabled={!ids.includes(option.id) && ids.length >= group.max}
                    onChange={(event) => pick(option.id, event.target.checked)} />
                  {option.name}
                  {option.priceChangeCents ? <span className="text-xs">{option.priceChangeCents > 0 ? "+" : "−"}{cents(Math.abs(option.priceChangeCents))}</span> : null}
                </label>
              ))}
            </div>
          </fieldset>
        );
      })}
      <label className="grid gap-1">
        Quantity{line.pricingMode === "per_person" && line.typedQuantity === null ? " (follows guests)" : ""}
        <span className="flex gap-2">
          <input
            inputMode="numeric"
            value={line.typedQuantity ?? quantity}
            onChange={(event) => {
              const value = Number(event.target.value);
              if (Number.isInteger(value) && value >= 1) onChange({ typedQuantity: value });
            }}
            className={`${field} w-24`}
          />
          {line.pricingMode === "per_person" && line.typedQuantity !== null ? (
            <button type="button" onClick={() => onChange({ typedQuantity: null })} className="text-xs font-semibold">Follow guests</button>
          ) : null}
        </span>
      </label>
      <label className="grid gap-1">
        Unit price ($)
        <input
          inputMode="decimal"
          defaultValue={(line.repriceCents ?? line.basePriceCents) / 100}
          onChange={(event) => {
            const raw = event.target.value.trim();
            if (!/^\d+(\.\d{1,2})?$/.test(raw)) return;
            const value = Math.round(Number(raw) * 100);
            onChange({ repriceCents: value === line.basePriceCents ? null : value });
          }}
          className={`${field} w-28`}
        />
      </label>
      <label className="grid gap-1">
        Status
        <select value={line.status} onChange={(event) => onChange({ status: event.target.value as LineStatus })} className={field}>
          <option value="included">Included</option>
          <option value="optional">Optional (offered, not in total)</option>
          <option value="internal">Internal (kitchen only)</option>
        </select>
      </label>
      <label className="grid gap-1">
        Section
        <select value={line.section ?? ""} onChange={(event) => onChange({ section: event.target.value || null })} className={field}>
          <option value="">No section</option>
          {sections.map((s) => <option key={s} value={s}>{s}</option>)}
        </select>
      </label>
      <label className="grid gap-1">
        Client note
        <input value={line.clientNote} maxLength={500} onChange={(event) => onChange({ clientNote: event.target.value })} className={field} />
      </label>
      <label className="grid gap-1">
        Kitchen note
        <input value={line.kitchenNote} maxLength={500} onChange={(event) => onChange({ kitchenNote: event.target.value })} className={field} />
      </label>
      <div className="flex flex-wrap gap-3 sm:col-span-2">
        <button type="button" onClick={() => onMove(-1)} className="text-xs font-semibold">Move up</button>
        <button type="button" onClick={() => onMove(1)} className="text-xs font-semibold">Move down</button>
        <button type="button" onClick={onRemove} className="ml-auto text-xs font-semibold text-[#8a2702]">Remove line</button>
      </div>
    </div>
  );
}
