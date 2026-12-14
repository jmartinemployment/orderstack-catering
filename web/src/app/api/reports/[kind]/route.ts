import { cookies } from "next/headers";
import { getReport, type ReportFormat } from "@/lib/catering-jobs";
import { listLocations } from "@/lib/catering-api";
import { locationZones, todayIn } from "@/lib/local-time";
import { groupFor, rangeOf, REPORT_TABS } from "@/lib/report-range";
import { readSession } from "@/lib/session";

/** A CSV cell: money as dollars with two decimals, percents and counts as numbers, days as yyyy-MM-dd, text quoted when it must be. */
function cell(value: string | null | undefined, format: ReportFormat): string {
  if (value === null || value === undefined) return "";
  const text = format === "money" ? (Number(value) / 100).toFixed(2) : value;
  // A leading =, +, - or @ would run as a formula in a spreadsheet; it is quoted with a leading apostrophe.
  const safe = format === "text" && /^[=+\-@]/.test(text) ? `'${text}` : text;
  return /[",\n\r]/.test(safe) ? `"${safe.replaceAll('"', '""')}"` : safe;
}

/** Download CSV (Sprint 10.5): one table of a report, the same rows and range the screen shows. */
export async function GET(request: Request, context: { params: Promise<{ kind: string }> }) {
  const { kind } = await context.params;
  const tab = REPORT_TABS.find(([value]) => value === kind)?.[0];
  if (!tab) return new Response("That report is unknown.", { status: 404 });
  const session = await readSession(await cookies());
  if (!session) return new Response("Sign in.", { status: 401 });
  const url = new URL(request.url);
  const locations = await listLocations(session.accessToken);
  if (!locations.ok) return new Response(locations.detail, { status: locations.status });
  const zones = locationZones(locations.value);
  if (!zones.first) return new Response("Set a location's time zone in Settings first.", { status: 400 });
  const location = locations.value.find((l) => l.id === url.searchParams.get("location")) ?? null;
  const range = rangeOf(url.searchParams.get("preset") ?? undefined, todayIn(location?.timeZone ?? zones.first),
    url.searchParams.get("from") ?? undefined, url.searchParams.get("to") ?? undefined);
  const report = await getReport(session.accessToken, tab, range.from, range.to, location?.id ?? null, groupFor(range.from, range.to));
  if (!report.ok) return new Response(report.detail, { status: report.status });
  const table = report.value.tables[Number(url.searchParams.get("table") ?? "0")] ?? report.value.tables[0];
  if (!table) return new Response("That report has no table.", { status: 404 });
  const lines = [
    table.columns.map((c) => cell(c.label, "text")).join(","),
    ...table.rows.map((row) => table.columns.map((c) => cell(row[c.key], c.format)).join(",")),
  ];
  const name = `${tab}-${table.title.toLowerCase().replace(/[^a-z0-9]+/g, "-")}-${range.from}-to-${range.to}.csv`;
  return new Response(`${lines.join("\r\n")}\r\n`, {
    headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": `attachment; filename="${name}"` },
  });
}
