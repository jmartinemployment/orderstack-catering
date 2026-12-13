"use client";

import { useState } from "react";
import { choosePrompt, NEW_ID, type ChoiceGroup } from "@/lib/choices";

const field = "h-10 rounded border border-black/15 px-2";

/** "1.50" → 150; "-0.50" → -50; anything else 0. */
const centsOf = (raw: string) => (/^-?\d+(\.\d{1,2})?$/.test(raw.trim()) ? Math.round(Number(raw.trim()) * 100) : 0);

/**
 * The menu editor's Choices section (Sprint 5.3): groups such as "Sides, choose 2", each with the least and most picks and options that
 * each carry a price change. Written to the form as one hidden field; GeekAPI checks it and gives new groups and options their ids.
 */
export function ChoiceGroupsEditor({ initial }: { initial: ChoiceGroup[] }) {
  const [groups, setGroups] = useState<ChoiceGroup[]>(initial);
  const [prices, setPrices] = useState<Record<string, string>>({});
  const set = (i: number, patch: Partial<ChoiceGroup>) => setGroups(groups.map((g, j) => (j === i ? { ...g, ...patch } : g)));

  return (
    <div className="grid gap-4">
      <input type="hidden" name="choiceGroups" value={JSON.stringify(groups)} />
      {groups.length === 0 ? <p className="text-sm">No choices. Add a group for picks such as sides or a protein.</p> : null}
      {groups.map((group, i) => (
        <div key={i} className="grid gap-2 rounded border border-black/10 p-3 text-sm">
          <div className="grid gap-2 sm:grid-cols-[1fr_5rem_5rem_auto] sm:items-end">
            <label className="grid gap-1">
              Group name
              <input value={group.name} maxLength={60} required placeholder="Sides" onChange={(e) => set(i, { name: e.target.value })} className={field} />
            </label>
            <label className="grid gap-1">
              Least
              <input type="number" min={0} max={30} value={group.min} onChange={(e) => set(i, { min: Math.max(0, Math.round(Number(e.target.value) || 0)) })} className={field} />
            </label>
            <label className="grid gap-1">
              Most
              <input type="number" min={1} max={30} value={group.max} onChange={(e) => set(i, { max: Math.max(1, Math.round(Number(e.target.value) || 1)) })} className={field} />
            </label>
            <button type="button" onClick={() => setGroups(groups.filter((_, j) => j !== i))} className="h-10 font-semibold">Remove group</button>
          </div>
          <p className="text-xs">Guests see “{group.name || "This group"}, {choosePrompt(group).toLowerCase()}”.</p>
          <ul className="grid gap-2">
            {group.options.map((option, k) => {
              const key = `${i}-${k}`;
              return (
                <li key={k} className="grid gap-2 sm:grid-cols-[1fr_7rem_auto] sm:items-end">
                  <label className="grid gap-1">
                    Option
                    <input value={option.name} maxLength={80} required placeholder="Arroz chaufa"
                      onChange={(e) => set(i, { options: group.options.map((o, m) => (m === k ? { ...o, name: e.target.value } : o)) })} className={field} />
                  </label>
                  <label className="grid gap-1">
                    Price change ($)
                    <input inputMode="decimal" value={prices[key] ?? (option.priceChangeCents / 100).toFixed(2)}
                      onChange={(e) => {
                        setPrices({ ...prices, [key]: e.target.value });
                        set(i, { options: group.options.map((o, m) => (m === k ? { ...o, priceChangeCents: centsOf(e.target.value) } : o)) });
                      }} className={field} />
                  </label>
                  <button type="button" className="h-10 font-semibold"
                    onClick={() => set(i, { options: group.options.filter((_, m) => m !== k) })}>Remove</button>
                </li>
              );
            })}
          </ul>
          <button type="button" className="w-fit font-semibold"
            onClick={() => set(i, { options: [...group.options, { id: NEW_ID, name: "", priceChangeCents: 0 }] })}>+ Add option</button>
        </div>
      ))}
      <button type="button" className="w-fit text-sm font-semibold"
        onClick={() => setGroups([...groups, { id: NEW_ID, name: "", min: 1, max: 1, options: [{ id: NEW_ID, name: "", priceChangeCents: 0 }] }])}>
        + Add choice group
      </button>
    </div>
  );
}
