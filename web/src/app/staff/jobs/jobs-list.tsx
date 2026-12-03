import Link from "next/link";
import { cookies } from "next/headers";
import { listJobs } from "@/lib/catering-jobs";
import { readSession } from "@/lib/session";

export async function JobsList({
  searchParams,
}: {
  searchParams: Promise<{ status?: string | string[]; notice?: string | string[] }>;
}) {
  const params = await searchParams;
  const notice = typeof params.notice === "string" ? params.notice : null;
  const status = typeof params.status === "string" ? params.status : undefined;
  const session = await readSession(await cookies());
  if (!session) return <p>No staff session on this request.</p>;
  const jobs = await listJobs(session.accessToken, status);
  if (!jobs.ok) {
    return <p role="alert">GeekAPI refused the jobs ({jobs.status}): {jobs.detail}</p>;
  }
  const today = new Date().toISOString().slice(0, 10);
  return (
    <div className="flex flex-col gap-4">
      <p className="text-sm"><Link href={`/jobs/day/${today}`} className="underline">Today’s dispatch</Link></p>
      {notice ? <p role="status" className="rounded border border-black/10 px-3 py-2 text-sm dark:border-white/15">{notice}</p> : null}
      {jobs.value.length === 0 ? <p>No jobs{status ? ` with status ${status}` : " in progress"}.</p> : null}
      <ul className="flex flex-col gap-3">
        {jobs.value.map((job) => (
          <li key={job.id}>
            <Link href={`/jobs/${job.id}`} className="block rounded border border-black/10 px-3 py-2 dark:border-white/15">
              <span className="font-medium">{job.contactName || job.accountName || job.venue}</span>
              <span className="mt-1 block text-sm text-zinc-500">
                {job.guestCount} guests · {job.serviceStyle} · {job.status} · revision {job.revision}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
