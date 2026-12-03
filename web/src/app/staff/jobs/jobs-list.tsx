import Link from "next/link";
import { cookies } from "next/headers";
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
  const kind = channel ? `${channel} jobs` : "jobs";
  const where = status ? `with status ${status}` : "in progress";
  return (
    <div className="flex flex-col gap-4">
      <p className="text-sm"><Link href={`/jobs/day/${today}`} className="underline">Today’s dispatch</Link></p>
      <nav className="flex flex-col gap-2 text-sm" aria-label="Job filters">
        <p className="flex flex-wrap gap-3">
          {statuses.map((item) => (
            <Link key={item.id || "in-progress"} href={jobsHref(item.id, channel)} className={item.id === (status ?? "") ? "font-medium" : "underline"}>
              {item.label}
            </Link>
          ))}
        </p>
        <p className="flex flex-wrap gap-3">
          {channels.map((item) => (
            <Link key={item.id || "every-channel"} href={jobsHref(status, item.id)} className={item.id === (channel ?? "") ? "font-medium" : "underline"}>
              {item.label}
            </Link>
          ))}
        </p>
      </nav>
      {notice ? <p role="status" className="rounded border border-black/10 px-3 py-2 text-sm dark:border-white/15">{notice}</p> : null}
      {jobs.value.length === 0 ? <p>No {kind} {where}.</p> : null}
      <ul className="flex flex-col gap-3">
        {jobs.value.map((job) => (
          <li key={job.id}>
            <Link href={`/jobs/${job.id}`} className="block rounded border border-black/10 px-3 py-2 dark:border-white/15">
              <span className="font-medium">{job.contactName || job.accountName || job.venue}</span>
              <span className="mt-1 block text-sm text-zinc-500">
                {job.channel} · {job.guestCount} guests · {job.serviceStyle} · {job.status} · revision {job.revision}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
