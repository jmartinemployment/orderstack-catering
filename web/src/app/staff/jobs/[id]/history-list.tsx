import type { FieldChange, RevisionEntry } from "@/lib/catering-jobs";

function local(iso: string | null, timeZone: string): string {
  if (!iso) return "—";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return new Intl.DateTimeFormat("en-US", { timeZone, weekday: "short", month: "short", day: "numeric", hour: "numeric", minute: "2-digit" })
    .format(date)
    .replace(" AM", " am")
    .replace(" PM", " pm");
}

/** A change in words (Sprint 3.1): clocks in the location's time, lines added or removed, notes "changed", an override with its reason. */
export function changeText(change: FieldChange, timeZone: string): string {
  if (change.field === "override") return `${change.label}: ${change.to ?? ""}${change.from ? ` (${change.from})` : ""}`;
  if (change.field === "cancelReason") return `Reason: ${change.to ?? ""}`;
  if (change.field.startsWith("lineNotes:")) return `${change.label}: notes or section changed`;
  if (change.field.startsWith("line:")) {
    if (change.from === null) return `${change.label} added (${change.to})`;
    if (change.to === null) return `${change.label} removed`;
    return `${change.label} ${change.from} → ${change.to}`;
  }
  if (change.field.endsWith("At")) return `${change.label} ${local(change.from, timeZone)} → ${local(change.to, timeZone)}`;
  if (change.field.endsWith("Note") || change.field === "dietaryNeeds") {
    return change.to === null ? `${change.label} cleared` : `${change.label}: “${change.to}”`;
  }
  if (change.to === null) return `${change.label} cleared`;
  if (change.from === null) return `${change.label} set to ${change.to.replaceAll("_", " ")}`;
  return `${change.label} ${change.from.replaceAll("_", " ")} → ${change.to.replaceAll("_", " ")}`;
}

/** History (Sprint 3.1 and 3.3): each revision, newest first, with who saved it, when, and every field it changed. */
export function HistoryList({ entries, timeZone }: { entries: RevisionEntry[]; timeZone: string }) {
  if (entries.length === 0) return <p>No revisions are recorded for this job yet.</p>;
  return (
    <ol className="border-t border-black/10">
      {entries.map((entry) => (
        <li key={`${entry.revision}-${entry.createdAt}`} className="border-b border-black/10 py-3">
          <p className="text-sm">
            <span className="font-semibold text-[#0B162A]">Revision {entry.revision}</span> · {entry.authorName ?? (entry.authorId ? "Staff" : "Guest or system")} ·{" "}
            {local(entry.createdAt, timeZone)}
          </p>
          {entry.changes.length > 0 ? (
            <ul className="mt-1 list-disc pl-5 text-sm">
              {entry.changes.map((change, i) => <li key={i}>{changeText(change, timeZone)}</li>)}
            </ul>
          ) : (
            <p className="mt-1 text-sm">{entry.summary}</p>
          )}
        </li>
      ))}
    </ol>
  );
}
