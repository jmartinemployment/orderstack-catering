import Link from "next/link";
import { cookies } from "next/headers";
import { LocationChoice } from "@/app/staff/location-choice";
import { LineEditor } from "@/app/staff/line-editor";
import { NotesFields } from "@/app/staff/notes-fields";
import { createPhoneJob } from "@/app/staff/jobs/actions";
import { CustomerSearch, type CustomerChoice } from "@/app/staff/jobs/new/customer-search";
import { WhenWhere } from "@/app/staff/jobs/new/when-where";
import { chooseLocation, clockRulesFor, getMenuLists, listItems, listLocations, listZones, SERVICE_STYLES } from "@/lib/catering-api";
import { getJob, getLastOrder, type CateringLine } from "@/lib/catering-jobs";
import { dayKey, dayLabel } from "@/app/staff/staff-format";
import { TimeZoneNotice } from "@/app/staff/time-zone-notice";
import { ConnectBooksLink, StaffNotice } from "@/app/staff/connect-books-notice";
import { customersConnected, listCustomers } from "@/lib/catering-ledger";
import { readSession } from "@/lib/session";
import { preferredLocationId } from "@/lib/location-preference";

/** date (Sprint 8.1): "New phone order on {date}" from the calendar sets the day; the time is typed. */
type Params = {
  notice?: string | string[];
  location?: string | string[];
  customer?: string | string[];
  reorder?: string | string[];
  new?: string | string[];
  from?: string | string[];
  date?: string | string[];
};
const one = (value: string | string[] | undefined) => (typeof value === "string" ? value : undefined);
const field = "h-10 rounded border border-black/10 px-2 dark:border-white/15";

function Step({ n, title, children }: { n: number; title: string; children: React.ReactNode }) {
  return (
    <section className="grid gap-3 border-b border-black/10 pb-5">
      <h2 className="text-sm font-bold uppercase tracking-wide"><span className="mr-2 text-[#C83803]">{n}</span>{title}</h2>
      {children}
    </section>
  );
}

/**
 * /jobs/new, the new phone order (Sprint 2.6): 1 Customer, 2 When and where, 3 Menu, 4 Notes, and "Save job", which creates the job at
 * revision 1. A returning client takes one search and Reorder (lines, service, guests and address copied; the date left empty).
 */
export async function NewJobForm({ searchParams }: { searchParams: Promise<Params> }) {
  const params = await searchParams;
  const session = await readSession(await cookies());
  if (!session) return <p>No staff session on this request.</p>;
  // Every order is for a customer in the business's Geek-Accounting workspace (P2.3).
  const connected = await customersConnected(session.accessToken);
  if (!connected.ok) return <p role="alert">GeekAPI refused the customer check ({connected.status}): {connected.detail}</p>;
  if (!connected.value) return <p role="status"><ConnectBooksLink /></p>;
  const locations = await listLocations(session.accessToken);
  if (!locations.ok) return <p role="alert">GeekAPI refused the locations ({locations.status}): {locations.detail}</p>;
  if (locations.value.length === 0) return <p role="alert">GeekAPI returned no catering location.</p>;
  const location = chooseLocation(locations.value, await preferredLocationId(one(params.location) ?? null));
  if (!location) return <LocationChoice path="/jobs/new" locations={locations.value} />;
  if (!location.timeZone) return <TimeZoneNotice names={[location.name]} />;
  const zone = location.timeZone;

  const [customers, items, zones, menuLists] = await Promise.all([
    listCustomers(session.accessToken),
    listItems(session.accessToken, location.id),
    listZones(session.accessToken, location.id),
    getMenuLists(session.accessToken),
  ]);
  if (!customers.ok) return <p role="alert">GeekAPI refused the customers ({customers.status}): {customers.detail}</p>;
  if (!items.ok) return <p role="alert">GeekAPI refused the menu ({items.status}): {items.detail}</p>;
  if (!zones.ok) return <p role="alert">GeekAPI refused the zones ({zones.status}): {zones.detail}</p>;
  const rules = clockRulesFor(location, zones.value);

  const day = /^\d{4}-\d{2}-\d{2}$/.test(one(params.date) ?? "") ? one(params.date)! : null;
  const href = (extra: Record<string, string>) => `/jobs/new?${new URLSearchParams({ location: location.id, ...(day ? { date: day } : {}), ...extra }).toString()}`;
  // "Duplicate to a new date" (Sprint 3.2) copies a given job the way Reorder copies the last one.
  const fromId = one(params.from);
  const source = fromId && /^[0-9a-f-]{36}$/i.test(fromId) ? await getJob(session.accessToken, fromId) : null;
  const sourceJob = source?.ok && source.value.locationId === location.id ? source.value : null;
  const chosen = customers.value.find((c) => c.id === (one(params.customer) ?? sourceJob?.customerId ?? undefined)) ?? null;
  const fresh = !chosen && one(params.new) === "1";
  const last = chosen ? await getLastOrder(session.accessToken, chosen.id) : null;
  const lastOrder = last?.ok ? last.value : null;
  const reorder = sourceJob && chosen ? sourceJob : chosen && lastOrder && one(params.reorder) === "1" ? lastOrder.job : null;
  const primary = chosen?.contacts.find((c) => c.isPrimary) ?? chosen?.contacts[0] ?? null;
  const lastDay = lastOrder ? dayLabel(dayKey(lastOrder.job.deliverByAt, zone)) : null;

  const choices: CustomerChoice[] = customers.value.filter((c) => !c.archived).map((c) => {
    const p = c.contacts.find((k) => k.isPrimary) ?? c.contacts[0];
    return {
      id: c.id,
      name: c.name,
      words: [c.name, c.email, c.phone, ...c.contacts.flatMap((k) => [k.name, k.email, k.phone])].filter((w): w is string => !!w),
      line: [p?.name, p?.phone ?? c.phone, p?.email ?? c.email].filter(Boolean).join(" · "),
    };
  });
  const hrefFor = Object.fromEntries(choices.map((c) => [c.id, href({ customer: c.id })]));

  // Reorder copies the lines as they were (typed quantities stay typed; per-person lines follow the new guest count).
  const selected: CateringLine[] | undefined = reorder?.lines;

  return (
    <div className="grid gap-5">
      <StaffNotice notice={one(params.notice) ?? null} />
      <Step n={1} title="Customer">
        {chosen ? (
          <div className="grid gap-2">
            <p>
              <span className="font-semibold text-[#0B162A]">{chosen.name}</span>
              {[primary?.name, primary?.phone ?? chosen.phone].filter(Boolean).map((v) => ` · ${v}`).join("")}
              {lastOrder ? ` · ${lastOrder.jobCount} ${lastOrder.jobCount === 1 ? "job" : "jobs"}, last ${lastDay}` : " · no earlier orders"}
            </p>
            <div className="flex flex-wrap items-center gap-3 text-sm">
              {lastOrder ? (
                <Link href={href({ customer: chosen.id, reorder: "1" })} className={`btn no-underline ${reorder ? "btn-primary" : "border border-black/15 bg-white text-[#0B162A]"}`}>
                  Reorder {lastDay} order
                </Link>
              ) : null}
              <Link href={href({ customer: chosen.id })} className={`btn no-underline ${reorder ? "border border-black/15 bg-white text-[#0B162A]" : "btn-primary"}`}>Start empty</Link>
              <Link href={href({})} className="font-semibold text-[#0B162A]">Change customer</Link>
            </div>
            {chosen.settings.defaultDeliveryNotes ? <p className="text-sm">Delivery notes: {chosen.settings.defaultDeliveryNotes}</p> : null}
          </div>
        ) : fresh ? (
          <p className="text-sm">A new account: the customer and its contact are created in Geek-Accounting when the job saves. <Link href={href({})} className="font-semibold">Search instead</Link></p>
        ) : (
          <>
            <CustomerSearch customers={choices} hrefFor={hrefFor} />
            <p className="text-sm">or <Link href={href({ new: "1" })} className="font-semibold text-[#0B162A]">+ New account</Link></p>
          </>
        )}
      </Step>

      {chosen || fresh ? (
        <form action={createPhoneJob} className="grid gap-5">
          <input type="hidden" name="locationId" value={location.id} />
          <input type="hidden" name="back" value={chosen ? href({ customer: chosen.id, ...(reorder ? { reorder: "1" } : {}) }) : href({ new: "1" })} />
          {chosen ? (
            <>
              <input type="hidden" name="customerId" value={chosen.id} />
              {chosen.contacts.length > 0 ? (
                <label className="grid gap-1 text-sm sm:max-w-md">
                  Contact
                  <select name="contactId" defaultValue={primary?.id ?? ""} className={field}>
                    {chosen.contacts.map((c) => (
                      <option key={c.id} value={c.id}>{c.name}{c.phone ? `, ${c.phone}` : ""}{c.isPrimary ? " (primary)" : ""}</option>
                    ))}
                  </select>
                </label>
              ) : (
                <label className="grid gap-1 text-sm sm:max-w-md">
                  Contact name
                  <input name="contactName" className={field} />
                </label>
              )}
            </>
          ) : (
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="grid gap-1 text-sm">
                Company (empty for a walk-in or a person)
                <input name="accountName" maxLength={200} className={field} />
              </label>
              <label className="grid gap-1 text-sm">
                Contact name
                <input name="contactName" required maxLength={200} className={field} />
              </label>
              <label className="grid gap-1 text-sm">
                Phone
                <input name="contactPhone" maxLength={50} className={field} />
              </label>
              <label className="grid gap-1 text-sm">
                Email
                <input name="contactEmail" type="email" maxLength={200} className={field} />
              </label>
            </div>
          )}

          <Step n={2} title="When and where">
            {rules ? (
              <WhenWhere
                styles={SERVICE_STYLES}
                initial={{
                  serviceStyle: reorder?.serviceStyle ?? "drop_off",
                  guestCount: reorder?.guestCount ?? 10,
                  venue: reorder?.venue ?? "",
                  deliverByAt: day ? `${day}T12:00` : "",
                }}
                zones={zones.value}
                items={items.value.map((i) => ({ id: i.id, name: i.name, pricingMode: i.pricingMode, servings: i.servings, unitPriceCents: i.unitPriceCents, leadTimeMinutes: i.leadTimeMinutes }))}
                rules={rules}
                locationId={location.id}
                timeZone={zone}
              />
            ) : null}
          </Step>

          <Step n={3} title="Menu">
            <LineEditor items={items.value} selected={selected} initialGuests={reorder?.guestCount ?? 10} zones={zones.value} />
          </Step>

          <Step n={4} title="Notes">
            <NotesFields
              kitchenNote={reorder?.dietaryNotes ?? null}
              notes={reorder?.eventNotes ? { ...reorder.eventNotes, internal: null } : null}
              allergens={menuLists.ok ? menuLists.value.allergens : undefined}
            />
          </Step>

          <div className="sticky bottom-0 flex items-center justify-end gap-3 border-t border-black/10 bg-white py-3 dark:bg-black">
            <span className="text-sm">Revision 1, at {location.name}</span>
            <button type="submit" className="btn btn-primary">Save job</button>
          </div>
        </form>
      ) : null}
    </div>
  );
}
