"use client";

import { useActionState, useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import type { TabSaveState } from "@/app/staff/save-state";

/** Fields that never bump a revision (plans/application.md, "What bumps a revision"). */
const NO_BUMP = new Set(["internalNote", "contactName", "contactEmail", "contactPhone"]);
const META = new Set(["id", "version", "tab", "customerId", "contactId"]);

interface Pending {
  field: string;
  text: string;
  bumps: boolean;
}

function snapshot(form: HTMLFormElement): Map<string, string> {
  const values = new Map<string, string>();
  for (const [name, value] of new FormData(form).entries()) {
    if (META.has(name) || typeof value !== "string") continue;
    values.set(name, values.has(name) ? `${values.get(name)}\u0000${value}` : value);
  }
  return values;
}

const short = (value: string) => (value.length > 40 ? `${value.slice(0, 40)}…` : value || "empty");
const clock = (value: string) => value.replace("T", " ");

/** The menu lines' differences, item by item, in words. */
function lineChanges(before: string, after: string, names: Record<string, string>): Pending[] {
  type Line = { cateringItemId: string; quantity: number | null; unitPriceCents?: number | null; status?: string };
  const read = (json: string): Map<string, Line> => {
    try {
      return new Map((JSON.parse(json) as Line[]).map((line) => [line.cateringItemId, line]));
    } catch {
      return new Map();
    }
  };
  const was = read(before);
  const now = read(after);
  const describe = (line: Line) =>
    `${line.quantity ?? "follows guests"}${line.unitPriceCents != null ? ` at $${(line.unitPriceCents / 100).toFixed(2)}` : ""}${line.status && line.status !== "included" ? ` · ${line.status}` : ""}`;
  const out: Pending[] = [];
  for (const [id, line] of now) {
    const old = was.get(id);
    const name = names[id] ?? "A line";
    if (!old) out.push({ field: `line:${id}`, text: `${name} added (${describe(line)})`, bumps: true });
    else if (JSON.stringify(old) !== JSON.stringify(line)) out.push({ field: `line:${id}`, text: `${name} ${describe(old)} → ${describe(line)}`, bumps: true });
  }
  for (const [id] of was) if (!now.has(id)) out.push({ field: `line:${id}`, text: `${names[id] ?? "A line"} removed`, bumps: true });
  return out;
}

/**
 * The revision save bar (Sprint 3.3; a quote's version save bar, 3.6), around one edited tab's form. It lists the pending changes, reads "Save" or "Save as revision N"
 * by the revision rule, and "Discard" restores the saved values. A stale save (409) shows the conflict banner: who saved first, when,
 * as which revision and what they changed. "Reload" takes the current version and keeps the person's edits, so saving again applies
 * them on top.
 */
export function SaveBar({
  action,
  hidden,
  labels,
  lineNames = {},
  revision,
  version,
  timeZone,
  unit = "revision",
  everySaveBumps = false,
  children,
}: {
  action: (state: TabSaveState, form: FormData) => Promise<TabSaveState>;
  hidden: Record<string, string>;
  /** Field name → label, in the order changes are listed. */
  labels: Record<string, string>;
  lineNames?: Record<string, string>;
  revision: number;
  version: number;
  timeZone: string;
  /** A quote saves versions (Sprint 3.6); a job, revisions. */
  unit?: "revision" | "version";
  /** Every quote save writes the next version, so the button always reads "Save as version N". */
  everySaveBumps?: boolean;
  children: ReactNode;
}) {
  const form = useRef<HTMLFormElement>(null);
  const saved = useRef<Map<string, string> | null>(null);
  const [state, formAction, saving] = useActionState(action, { status: "idle" });
  const [generation, setGeneration] = useState(0);
  const [pending, setPending] = useState<Pending[]>([]);
  const [reloaded, setReloaded] = useState<number | null>(null);

  const compute = useCallback(() => {
    if (!form.current || !saved.current) return;
    const now = snapshot(form.current);
    const order = Object.keys(labels);
    const out: Pending[] = [];
    for (const [name, value] of now) {
      const before = saved.current.get(name) ?? "";
      if (before === value) continue;
      if (name === "lines") {
        out.push(...lineChanges(before, value, lineNames));
        continue;
      }
      const label = labels[name] ?? name;
      const at = name.endsWith("At");
      const text = name.endsWith("Note") || name === "dietaryNotes" || name === "dietaryNeeds"
        ? `${label} changed`
        : `${label} ${at ? clock(before) : short(before)} → ${at ? clock(value) : short(value)}`;
      out.push({ field: name, text, bumps: !NO_BUMP.has(name) });
    }
    out.sort((a, b) => {
      const ia = order.indexOf(a.field.startsWith("line:") ? "lines" : a.field);
      const ib = order.indexOf(b.field.startsWith("line:") ? "lines" : b.field);
      return (ia < 0 ? 99 : ia) - (ib < 0 ? 99 : ib);
    });
    setPending(out);
  }, [labels, lineNames]);

  // The saved values are what the form shows when it mounts; every edit after that is pending.
  useEffect(() => {
    const element = form.current;
    if (!element) return;
    if (!saved.current) saved.current = snapshot(element);
    compute();
    element.addEventListener("input", compute);
    element.addEventListener("change", compute);
    return () => {
      element.removeEventListener("input", compute);
      element.removeEventListener("change", compute);
    };
  }, [compute, generation]);

  const bumps = everySaveBumps || pending.some((p) => p.bumps);
  const conflict = state.status === "conflict" ? state : null;
  const currentVersion = reloaded ?? version;
  const nextRevision = (conflict && reloaded !== null ? conflict.revision : revision) + 1;
  const when = (iso: string | null) =>
    iso ? new Intl.DateTimeFormat("en-US", { timeZone, hour: "numeric", minute: "2-digit" }).format(new Date(iso)).toLowerCase() : "just now";

  return (
    <form ref={form} action={formAction} className="grid gap-4 pb-24">
      {Object.entries(hidden).map(([name, value]) => <input key={name} type="hidden" name={name} value={value} />)}
      <input type="hidden" name="version" value={currentVersion} />
      {conflict ? (
        <div role="alert" className="grid gap-2 rounded border border-[#C83803]/50 bg-[#C83803]/5 p-3 text-sm">
          <p className="font-semibold">
            Saved by {conflict.by ?? "someone else"} at {when(conflict.at)} as {unit} {conflict.revision}.
          </p>
          {conflict.changes.length > 0 ? (
            <ul className="list-disc pl-5">
              {conflict.changes.map((change, i) => <li key={i}>{change.label}{change.from || change.to ? `: ${change.from ?? "—"} → ${change.to ?? "—"}` : ""}</li>)}
            </ul>
          ) : null}
          {reloaded === null ? (
            <button type="button" onClick={() => setReloaded(conflict.version)} className="btn w-fit border border-black/15 bg-white text-[#0B162A]">
              Reload
            </button>
          ) : (
            <p>Your edits are kept below on top of {unit} {conflict.revision}. Save to apply them.</p>
          )}
        </div>
      ) : null}
      {state.status === "error" ? <p role="alert" className="rounded border border-[#C83803]/50 px-3 py-2 text-sm">{state.message}</p> : null}
      <div key={generation} className="grid gap-4">{children}</div>
      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-black/10 bg-white/95 px-4 py-3 backdrop-blur dark:bg-black/90">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-3">
          <p className="min-w-0 flex-1 text-sm">
            {pending.length === 0 ? "No changes." : (
              <>
                <span className="font-semibold">{pending.length} {pending.length === 1 ? "change" : "changes"}:</span>{" "}
                {pending.slice(0, 4).map((p) => p.text).join(" · ")}
                {pending.length > 4 ? ` · and ${pending.length - 4} more` : ""}
              </>
            )}
          </p>
          <button
            type="button"
            disabled={pending.length === 0 || saving}
            onClick={() => {
              setGeneration((g) => g + 1);
              setPending([]);
            }}
            className="btn border border-black/15 bg-white text-[#0B162A]"
          >
            Discard
          </button>
          <button type="submit" disabled={pending.length === 0 || saving} className="btn btn-primary">
            {saving ? "Saving…" : bumps ? `Save as ${unit} ${nextRevision}` : "Save"}
          </button>
        </div>
      </div>
    </form>
  );
}
