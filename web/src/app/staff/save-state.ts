import type { FieldChange } from "@/lib/catering-jobs";

/**
 * What a save tells its save bar (Sprint 3.3). A stale save names who saved first, when, as which revision or version and what they
 * changed; the form keeps the person's edits and takes the current version, so saving again applies them on top.
 */
export type TabSaveState =
  | { status: "idle" }
  | { status: "error"; message: string }
  | { status: "conflict"; version: number; revision: number; by: string | null; at: string | null; changes: FieldChange[] };
