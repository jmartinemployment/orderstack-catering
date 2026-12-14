import { businessHeader } from "@/lib/active-business";
import { cookies } from "next/headers";
import { oauthConfig } from "@/lib/env";
import { PAPER_KINDS } from "@/lib/catering-jobs";
import { sampleOn } from "@/lib/sample-mode";
import { readSession } from "@/lib/session";

const ID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const DAY = /^\d{4}-\d{2}-\d{2}$/;

/**
 * Print the day and Print selected (Sprint 8.7): one PDF of a paper for a location's day (`kind`, `locationId`, `date`) or for the jobs
 * ticked on /jobs (`kind`, `jobs` repeated). GeekAPI draws each job's paper from its current revision.
 */
export async function GET(request: Request) {
  const url = new URL(request.url);
  const kind = url.searchParams.get("kind") ?? "";
  if (!PAPER_KINDS.some(([value]) => value === kind)) return new Response("Choose the paper to print.", { status: 400 });
  const jobs = url.searchParams.getAll("jobs").filter((id) => ID.test(id));
  const locationId = url.searchParams.get("locationId") ?? "";
  const date = url.searchParams.get("date") ?? "";
  if (jobs.length === 0 && !(ID.test(locationId) && DAY.test(date))) {
    return new Response("Choose a day, or tick the jobs to print.", { status: 400 });
  }
  const session = await readSession(await cookies());
  if (!session) return new Response("Sign in.", { status: 401 });
  if (await sampleOn()) return new Response("The demo book has no papers to print.", { status: 409 });

  const query = new URLSearchParams({ kind });
  if (jobs.length > 0) for (const id of jobs) query.append("jobs", id);
  else {
    query.set("locationId", locationId);
    query.set("date", date);
  }
  const response = await fetch(new URL(`/api/catering/papers?${query}`, `${oauthConfig.geekApiUrl}/`), {
    headers: { Authorization: `Bearer ${session.accessToken}`, Accept: "application/pdf", ...(await businessHeader(session.accessToken)) },
    cache: "no-store",
  });
  if (!response.ok) return new Response((await response.text()).slice(0, 300), { status: response.status });
  return new Response(await response.arrayBuffer(), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": (response.headers.get("content-disposition") ?? "inline").replace(/^attachment/, "inline"),
    },
  });
}
