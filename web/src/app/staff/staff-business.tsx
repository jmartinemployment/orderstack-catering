import Link from "next/link";
import { cookies } from "next/headers";
import { chooseBusiness } from "@/app/staff/businesses/actions";
import { activeBusiness, activeScopes } from "@/lib/active-business";
import { oauthConfig } from "@/lib/env";
import { listMyBusinesses } from "@/lib/catering-businesses";
import { readSession } from "@/lib/session";

/** The business switcher (P1.2): shown when the person belongs to several businesses; a person with none is offered to create one. */
export async function StaffBusiness() {
  const session = await readSession(await cookies());
  if (!session) return null;
  const mine = await listMyBusinesses(session.accessToken);
  if (!mine.ok)
    return (
      <p role="alert" className="text-sm text-white">
        GeekAPI refused the businesses ({mine.status}).
      </p>
    );
  if (mine.value.length === 0) {
    return (
      <Link
        href="/businesses/new"
        className="text-sm font-semibold text-white underline"
      >
        Create your business
      </Link>
    );
  }
  const active = await activeBusiness(session.accessToken);
  // Admins invite people and pick their scopes in GeekOAuth, which owns memberships.
  const people =
    active &&
    (await activeScopes(session.accessToken)).has("catering.admin") ? (
      <a
        href={`${oauthConfig.issuer.replace(/\/$/, "")}/Business/${active}/Members`}
        className="text-sm text-white underline"
      >
        People
      </a>
    ) : null;
  if (mine.value.length === 1) {
    return (
      <div className="flex flex-col gap-1">
        <p className="text-sm font-semibold text-white">{mine.value[0].name}</p>
        {people}
      </div>
    );
  }
  return (
    <div className="flex flex-col gap-1">
      <form
        action={chooseBusiness}
        className="flex flex-col gap-2 text-sm text-white"
      >
        <label className="flex flex-col gap-1">
          <span className="text-white/60">Business</span>
          <select
            name="businessId"
            defaultValue={active ?? ""}
            className="rounded bg-white px-2 py-1 text-black"
          >
            {active ? null : <option value="">Choose a business</option>}
            {mine.value.map((b) => (
              <option key={b.id} value={b.id.toLowerCase()}>
                {b.name}
              </option>
            ))}
          </select>
        </label>
        <button type="submit" className="w-fit underline">
          Switch
        </button>
      </form>
      {people}
    </div>
  );
}
