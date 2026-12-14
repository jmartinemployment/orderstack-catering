/** Reports (Sprint 10.5): the date-range presets, in the location's local days, and the report tabs. */

export const REPORT_TABS = [
  ["sales", "Sales"],
  ["pipeline", "Pipeline"],
  ["due", "Due"],
  ["items", "Items"],
  ["accounts", "Accounts"],
  ["margin", "Margin"],
] as const;

export type ReportTab = (typeof REPORT_TABS)[number][0];

export const PRESETS = [
  ["this_week", "This week"],
  ["last_week", "Last week"],
  ["next_week", "Next week"],
  ["this_month", "This month"],
  ["last_month", "Last month"],
  ["last_90", "Last 90 days"],
  ["custom", "Custom"],
] as const;

export type Preset = (typeof PRESETS)[number][0];

function add(day: string, delta: number): string {
  const [y, m, d] = day.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d + delta)).toISOString().slice(0, 10);
}

function weekStart(day: string): string {
  const [y, m, d] = day.split("-").map(Number);
  return add(day, -new Date(Date.UTC(y, m - 1, d)).getUTCDay());
}

function monthBounds(day: string, delta: number): { from: string; to: string } {
  const [y, m] = day.split("-").map(Number);
  const first = new Date(Date.UTC(y, m - 1 + delta, 1));
  const last = new Date(Date.UTC(first.getUTCFullYear(), first.getUTCMonth() + 1, 0));
  return { from: first.toISOString().slice(0, 10), to: last.toISOString().slice(0, 10) };
}

const DAY = /^\d{4}-\d{2}-\d{2}$/;

/** The local days a preset covers on `today`; custom takes the typed days when they are valid. Week starts Sunday. */
export function rangeOf(preset: string | undefined, today: string, from?: string, to?: string): { preset: Preset; from: string; to: string } {
  switch (preset) {
    case "last_week":
      return { preset, from: add(weekStart(today), -7), to: add(weekStart(today), -1) };
    case "next_week":
      return { preset, from: add(weekStart(today), 7), to: add(weekStart(today), 13) };
    case "this_month":
      return { preset, ...monthBounds(today, 0) };
    case "last_month":
      return { preset, ...monthBounds(today, -1) };
    case "last_90":
      return { preset, from: add(today, -89), to: today };
    case "custom":
      if (from && to && DAY.test(from) && DAY.test(to) && from <= to) return { preset, from, to };
      return { preset: "this_week", from: weekStart(today), to: add(weekStart(today), 6) };
    default:
      return { preset: "this_week", from: weekStart(today), to: add(weekStart(today), 6) };
  }
}

/** Sales groups by day for a range up to two weeks, by week up to about three months, then by month. */
export function groupFor(from: string, to: string): "day" | "week" | "month" {
  const days = (Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / 86_400_000 + 1;
  return days <= 14 ? "day" : days <= 92 ? "week" : "month";
}
