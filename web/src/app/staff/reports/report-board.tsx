import Link from "next/link";
import { cookies } from "next/headers";
import { listLocations, dollars } from "@/lib/catering-api";
import { getReport, type Report, type ReportFormat } from "@/lib/catering-jobs";
import { locationZones, todayIn } from "@/lib/local-time";
import { groupFor, PRESETS, rangeOf, REPORT_TABS, type ReportTab } from "@/lib/report-range";
import { dayLabel } from "@/app/staff/staff-format";
import { TimeZoneNotice } from "@/app/staff/time-zone-notice";
import { readSession } from "@/lib/session";

export type ReportParams = {
  tab?: string | string[];
  preset?: string | string[];
  from?: string | string[];
  to?: string | string[];
  location?: string | string[];
};

const one = (value: string | string[] | undefined) => (typeof value === "string" ? value : undefined);
const field = "h-10 rounded border border-black/15 px-2";
const focus = "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C83803]";

/** A value as the screen reads it: money in dollars, a percent, a local day, or a count. */
export function shown(value: string | number | null | undefined, format: ReportFormat): string {
  if (value === null || value === undefined || value === "") return "—";
  if (format === "money") return `$${dollars(Number(value))}`;
  if (format === "percent") return `${Number(value).toFixed(1)}%`;
  if (format === "count") return Number(value).toLocaleString("en-US");
  if (format === "date" && typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value)) return dayLabel(value);
  return String(value);
}

/**
 * One chart per report (Sprint 10.5): a single series of bars in the brand ink on its own axis, labelled by its title, with each bar's
 * value on hover and the table below as its full view. A report with nothing to draw says so.
 */
function Chart({ chart }: { chart: NonNullable<Report["chart"]> }) {
  const points = chart.points.slice(0, 24);
  if (points.length === 0 || points.every((p) => p.value === 0)) return <p className="text-sm">Nothing to chart in this range.</p>;
  const max = Math.max(...points.map((p) => p.value), 0);
  const min = Math.min(...points.map((p) => p.value), 0);
  const span = max - min || 1;
  const width = 720;
  const height = 220;
  const top = 12;
  const bottom = 44;
  const plot = height - top - bottom;
  const slot = width / points.length;
  const bar = Math.max(4, Math.min(40, slot - 8));
  const zero = top + (max / span) * plot;
  return (
    <figure className="grid gap-2">
      <figcaption className="font-semibold text-[#0B162A]">{chart.title}</figcaption>
      <svg viewBox={`0 0 ${width} ${height}`} className="h-auto w-full" role="img" aria-label={`${chart.title}. The table below lists every value.`}>
        <line x1={0} x2={width} y1={zero} y2={zero} stroke="rgba(11,22,42,0.25)" strokeWidth={1} />
        {points.map((point, i) => {
          const h = (Math.abs(point.value) / span) * plot;
          const x = i * slot + (slot - bar) / 2;
          const y = point.value >= 0 ? zero - h : zero;
          const label = point.label.length > 14 ? `${point.label.slice(0, 13)}…` : point.label;
          return (
            <g key={`${point.label}-${i}`}>
              <title>{`${point.label}: ${shown(point.value, chart.format)}`}</title>
              <rect x={i * slot} y={top} width={slot} height={plot} fill="transparent" />
              <rect x={x} y={y} width={bar} height={Math.max(h, 1)} rx={4} fill={point.value >= 0 ? "#0B162A" : "#8a2702"} />
              {points.length <= 12 ? (
                <text x={i * slot + slot / 2} y={height - bottom + 16} textAnchor="middle" fontSize={11} fill="currentColor">{label}</text>
              ) : null}
            </g>
          );
        })}
        <text x={0} y={top - 2} fontSize={11} fill="currentColor">{shown(max, chart.format)}</text>
      </svg>
    </figure>
  );
}

/**
 * Reports (Sprint 10.5): six tabs, each with a date-range preset, a location filter, up to four headline numbers, one chart and its
 * tables, and "Download CSV" for each table, from the same rows the table shows.
 */
export async function ReportBoard({ searchParams }: { searchParams: Promise<ReportParams> }) {
  const params = await searchParams;
  const session = await readSession(await cookies());
  if (!session) return <p>No staff session on this request.</p>;
  const locations = await listLocations(session.accessToken);
  if (!locations.ok) return <p role="alert">GeekAPI refused the locations ({locations.status}): {locations.detail}</p>;
  const zones = locationZones(locations.value);
  if (!zones.first) return <TimeZoneNotice names={zones.missing} />;
  const tab: ReportTab = REPORT_TABS.find(([value]) => value === one(params.tab))?.[0] ?? "sales";
  const location = locations.value.find((l) => l.id === one(params.location)) ?? null;
  const today = todayIn(location?.timeZone ?? zones.first);
  const range = rangeOf(one(params.preset), today, one(params.from), one(params.to));
  const group = groupFor(range.from, range.to);
  const report = await getReport(session.accessToken, tab, range.from, range.to, location?.id ?? null, group);

  const query = (change: Record<string, string>) => {
    const next: Record<string, string> = { tab, preset: range.preset, ...(range.preset === "custom" ? { from: range.from, to: range.to } : {}), ...(location ? { location: location.id } : {}), ...change };
    return new URLSearchParams(next).toString();
  };

  return (
    <div className="flex flex-col gap-6">
      <nav aria-label="Reports" className="flex flex-wrap gap-x-5 gap-y-2 border-b border-black/10 pb-2">
        {REPORT_TABS.map(([value, label]) => (
          <Link key={value} href={`/reports?${query({ tab: value })}`} aria-current={tab === value ? "page" : undefined}
            className={`font-semibold no-underline ${focus} ${tab === value ? "text-[#C83803]" : "text-[#0B162A]"}`}>{label}</Link>
        ))}
      </nav>
      <form action="/reports" className="flex flex-wrap items-end gap-3 text-sm">
        <input type="hidden" name="tab" value={tab} />
        <label className="grid gap-1">Range
          <select name="preset" defaultValue={range.preset} className={field}>
            {PRESETS.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
          </select>
        </label>
        <label className="grid gap-1">From (custom)
          <input type="date" name="from" defaultValue={range.from} className={field} />
        </label>
        <label className="grid gap-1">To (custom)
          <input type="date" name="to" defaultValue={range.to} className={field} />
        </label>
        <label className="grid gap-1">Location
          <select name="location" defaultValue={location?.id ?? ""} className={field}>
            <option value="">Every location</option>
            {locations.value.map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}
          </select>
        </label>
        <button type="submit" className={`btn border border-black/15 bg-white text-[#0B162A] ${focus}`}>Show</button>
      </form>
      <p className="text-sm">{dayLabel(range.from)} to {dayLabel(range.to)}{location ? ` · ${location.name}` : " · every location"}</p>

      {!report.ok ? <p role="alert">GeekAPI refused the report ({report.status}): {report.detail}</p> : (
        <>
          <dl className="grid grid-cols-2 gap-3 md:grid-cols-4">
            {report.value.headlines.slice(0, 4).map((figure) => (
              <div key={figure.label} className="rounded border border-black/10 p-3">
                <dt className="text-sm">{figure.label}</dt>
                <dd className="font-[var(--font-sora)] text-2xl font-black text-[#0B162A] tabular-nums">{shown(figure.value, figure.format)}</dd>
              </div>
            ))}
          </dl>
          {report.value.chart ? <Chart chart={report.value.chart} /> : null}
          {report.value.tables.map((table, index) => (
            <section key={table.title} className="grid gap-2">
              <div className="flex flex-wrap items-baseline justify-between gap-3">
                <h2 className="font-semibold text-[#0B162A]">{table.title}</h2>
                <a href={`/api/reports/${tab}?${query({ table: String(index) })}`} className={`text-sm font-semibold ${focus}`}>Download CSV</a>
              </div>
              {table.rows.length === 0 ? <p className="text-sm">Nothing in this range.</p> : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead className="text-xs uppercase tracking-wide text-black/60">
                      <tr>
                        {table.columns.filter((c) => c.key !== "jobId" && c.key !== "customerId").map((column) => (
                          <th key={column.key} className={`py-2 pr-3 ${column.format === "text" || column.format === "date" ? "" : "text-right"}`}>{column.label}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {table.rows.map((row, r) => (
                        <tr key={r} className="border-t border-black/10">
                          {table.columns.filter((c) => c.key !== "jobId" && c.key !== "customerId").map((column, c) => {
                            const text = shown(row[column.key], column.format);
                            const link = c === 0 && row.jobId ? `/jobs/${row.jobId}` : c === 0 && row.customerId ? `/accounts/${row.customerId}` : null;
                            return (
                              <td key={column.key} className={`py-2 pr-3 ${column.format === "text" || column.format === "date" ? "" : "text-right tabular-nums"}`}>
                                {link ? <Link href={link} className="font-semibold text-[#0B162A]">{text}</Link> : text}
                              </td>
                            );
                          })}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          ))}
        </>
      )}
    </div>
  );
}
