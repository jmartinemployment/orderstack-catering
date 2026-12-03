import Link from "next/link";
import { cookies } from "next/headers";
import { statusLabel, when, who, words } from "@/app/staff/staff-format";
import { listJobs } from "@/lib/catering-jobs";
import { readSession } from "@/lib/session";

const statuses = [
  { id: "", label: "In progress" },
  { id: "confirmed", label: "Confirmed" },
  { id: "in_production", label: "In production" },
  { id: "out_for_delivery", label: "Out for delivery" },
  { id: "draft", label: "Draft" },
  { id: "cancelled", label: "Cancelled" },
];

const channels = [
  { id: "", label: "Every channel" },
  { id: "phone", label: "Phone" },
  { id: "storefront", label: "Storefront" },
  { id: "proposal", label: "Proposal" },
];

function filterClass(current: boolean): string {
  return `border-b-2 pb-0.5 font-semibold no-underline ${current ? "border-[#C83803] text-[#0B162A]" : "border-transparent text-[#0B162A]"}`;
}

function jobsHref(status?: string, channel?: string) {
  const query = new URLSearchParams();
  if (status) query.set("status", status);
  if (channel) query.set("channel", channel);
  const suffix = query.toString();
  return suffix ? `/jobs?${suffix}` : "/jobs";
}

export async function JobsList({
  searchParams,
}: {
  searchParams: Promise<{ status?: string | string[]; channel?: string | string[]; notice?: string | string[] }>;
}) {
  const params = await searchParams;
  const notice = typeof params.notice === "string" ? params.notice : null;
  const status = typeof params.status === "string" ? params.status : undefined;
  const channel = typeof params.channel === "string" ? params.channel : undefined;
  const session = await readSession(await cookies());
  if (!session) return <p>No staff session on this request.</p>;
  const jobs = await listJobs(session.accessToken, status, channel);
  if (!jobs.ok) {
    return <p role="alert">GeekAPI refused the jobs ({jobs.status}): {jobs.detail}</p>;
  }
  const today = new Date().toISOString().slice(0, 10);
  const kind = channel ? `${words(channel)} jobs` : "jobs";
  const where = status ? `with status ${words(status)}` : "in progress";
  return (
    <div className="flex flex-col gap-6">
      <p><Link href={`/jobs/day/${today}`} className="font-semibold text-[#0B162A] no-underline">Today’s dispatch</Link></p>
      <nav className="flex flex-col gap-3 text-sm" aria-label="Job filters">
        <p className="flex flex-wrap gap-x-4 gap-y-2">
          {statuses.map((item) => (
            <Link key={item.id || "in-progress"} href={jobsHref(item.id, channel)} className={filterClass(item.id === (status ?? ""))}>
              {item.label}
            </Link>
          ))}
        </p>
        <p className="flex flex-wrap gap-x-4 gap-y-2">
          {channels.map((item) => (
            <Link key={item.id || "every-channel"} href={jobsHref(status, item.id)} className={filterClass(item.id === (channel ?? ""))}>
              {item.label}
            </Link>
          ))}
        </p>
      </nav>
      {notice ? <p role="status" className="border border-black/10 px-3 py-2 text-sm">{notice}</p> : null}
      {jobs.value.length === 0 ? <p>No {kind} {where}.</p> : null}
      {jobs.value.length > 0 ? (
        <ul className="border-t border-black/10">
          {jobs.value.map((job) => (
            <li key={job.id} className="border-b border-black/10">
              <Link href={`/jobs/${job.id}`} className="flex items-baseline justify-between gap-6 py-3 no-underline">
                <span>
                  <span className="block font-semibold text-[#0B162A]">{who(job)}</span>
                  <span className="mt-1 block text-sm">
                    {words(job.channel)}, {job.guestCount} guests, {words(job.serviceStyle)}, {statusLabel[job.status] ?? words(job.status)}
                  </span>
                </span>
                <span className="shrink-0 text-sm">{when(job.deliverByAt)}</span>
              </Link>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}
