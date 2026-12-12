import type { EventNotes } from "@/lib/catering-jobs";

/** A job's or quote's notes on its sheet (Sprint 2.5), each labeled with where it prints. Staff see all four. */
export function NotesSummary({ kitchenNote, notes }: { kitchenNote: string | null; notes?: EventNotes | null }) {
  const rows = [
    ["Client", notes?.client],
    ["Kitchen", kitchenNote],
    ["Driver and setup", notes?.driver],
    ["Internal", notes?.internal],
  ].filter((row): row is [string, string] => !!row[1]);
  const needs = notes?.dietaryNeeds ?? [];
  if (rows.length === 0 && needs.length === 0) return null;
  return (
    <div className="grid gap-1 text-sm">
      {rows.map(([label, text]) => (
        <p key={label}><span className="font-semibold">{label}:</span> {text}</p>
      ))}
      {needs.map((need, i) => (
        <p key={i} className="font-semibold text-[#8a2702]">{need.guests} {need.guests === 1 ? "guest" : "guests"}: {need.need}</p>
      ))}
    </div>
  );
}
