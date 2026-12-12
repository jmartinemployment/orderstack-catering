"use client";

import { useState } from "react";
import type { DietaryNeed, EventNotes } from "@/lib/catering-jobs";

const field = "rounded border border-black/10 px-2 dark:border-white/15";

/**
 * Notes by destination (Sprint 2.5, Reference: Note destinations), shared by the job, phone order and quote. Each field says where it
 * prints. The kitchen note is the "dietaryNotes" field; the rest go as "clientNote", "driverNote", "internalNote" and "dietaryNeeds"
 * (JSON).
 */
export function NotesFields({
  kitchenNote,
  notes,
  allergens,
}: {
  kitchenNote?: string | null;
  notes?: EventNotes | null;
  /** The business's allergen list (Settings › Lists), to tag a need with an allergen. */
  allergens?: { key: string; label: string }[];
}) {
  const [needs, setNeeds] = useState<DietaryNeed[]>(() => notes?.dietaryNeeds ?? []);
  const change = (at: number, patch: Partial<DietaryNeed>) =>
    setNeeds((current) => current.map((need, i) => (i === at ? { ...need, ...patch } : need)));

  return (
    <fieldset className="grid gap-3 sm:col-span-2 sm:grid-cols-2">
      <legend className="text-sm font-medium">Notes</legend>
      <Note name="clientNote" label="Client note" where="Prints on the proposal and invoice. The client sees it." value={notes?.client} />
      <Note name="dietaryNotes" label="Kitchen note" where="Prints on the kitchen sheet and labels." value={kitchenNote} />
      <Note name="driverNote" label="Driver and setup" where="Prints on the driver sheet." value={notes?.driver} />
      <Note name="internalNote" label="Internal note" where="Prints nowhere. Staff only." value={notes?.internal} />

      <div className="grid gap-2 sm:col-span-2">
        <input type="hidden" name="dietaryNeeds" value={JSON.stringify(needs.filter((need) => need.need.trim()))} />
        <p className="text-sm">
          Allergens and dietary needs
          <span className="block text-xs">Print on the proposal, invoice, kitchen sheet, front of house sheet and labels.</span>
        </p>
        {needs.length === 0 ? <p className="text-xs">None yet.</p> : null}
        {needs.map((need, at) => (
          <div key={at} className="flex flex-wrap items-end gap-2 text-sm">
            <label className="grid gap-1">
              Guests
              <input
                type="number"
                min={1}
                value={need.guests}
                onChange={(event) => change(at, { guests: Math.max(1, Number(event.target.value) || 1) })}
                className={`${field} h-10 w-20`}
              />
            </label>
            <label className="grid flex-1 gap-1">
              Need
              <input
                value={need.need}
                maxLength={200}
                placeholder="Nut-free, vegan, no shellfish…"
                onChange={(event) => change(at, { need: event.target.value })}
                className={`${field} h-10 min-w-48`}
              />
            </label>
            {allergens && allergens.length > 0 ? (
              <label className="grid gap-1">
                Allergen
                <select value={need.allergen ?? ""} onChange={(event) => change(at, { allergen: event.target.value || null })} className={`${field} h-10`}>
                  <option value="">Not an allergen</option>
                  {allergens.map((a) => <option key={a.key} value={a.key}>{a.label}</option>)}
                </select>
              </label>
            ) : null}
            <button type="button" onClick={() => setNeeds((current) => current.filter((_, i) => i !== at))} className="h-10 text-xs font-semibold">
              Remove
            </button>
          </div>
        ))}
        <button type="button" onClick={() => setNeeds((current) => [...current, { guests: 1, need: "", allergen: null }])} className="w-fit text-sm font-semibold">
          + Add
        </button>
      </div>
    </fieldset>
  );
}

function Note({ name, label, where, value }: { name: string; label: string; where: string; value?: string | null }) {
  return (
    <label className="grid gap-1 text-sm">
      {label}
      <span className="text-xs">{where}</span>
      <textarea name={name} rows={2} maxLength={2000} defaultValue={value ?? ""} className={`${field} py-1`} />
    </label>
  );
}
