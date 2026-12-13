import { cookies } from "next/headers";
import { LocationChoice } from "@/app/staff/location-choice";
import { createLeadQuote } from "@/app/staff/quotes/actions";
import { listLocations, chooseLocation, SERVICE_STYLES } from "@/lib/catering-api";
import { getQuoteLists } from "@/lib/catering-jobs";
import { todayIn } from "@/lib/local-time";
import { TimeZoneNotice } from "@/app/staff/time-zone-notice";
import { sampleOn } from "@/lib/sample-mode";
import { readSession } from "@/lib/session";
import { preferredLocationId } from "@/lib/location-preference";
import { StaffNotice } from "@/app/staff/connect-books-notice";
import { addDays } from "@/app/staff/staff-format";

const field = "h-10 rounded border border-black/15 px-2";

/**
 * /quotes/new (Sprint 7.6): the request's fields (first name, last name, email, phone, company, date, approximate guests, service style,
 * budget, message) and the lead source from Settings › Lists. Saving creates the lead and its draft, as a guest's request on /quote
 * does; the menu, clocks and venue are filled in on the quote.
 */
export async function NewQuoteForm({ searchParams }: { searchParams: Promise<{ notice?: string | string[]; location?: string | string[] }> }) {
  const params = await searchParams;
  const notice = typeof params.notice === "string" ? params.notice : null;
  const session = await readSession(await cookies());
  if (!session) return <p>No staff session on this request.</p>;
  const [locations, lists] = await Promise.all([listLocations(session.accessToken), getQuoteLists(session.accessToken)]);
  if (!locations.ok) return <p role="alert">GeekAPI refused the locations ({locations.status}): {locations.detail}</p>;
  if (locations.value.length === 0) return <p role="alert">GeekAPI returned no catering location.</p>;
  const location = chooseLocation(locations.value, await preferredLocationId(typeof params.location === "string" ? params.location : null));
  if (!location) return <LocationChoice path="/quotes/new" locations={locations.value} />;
  if (!location.timeZone) return <TimeZoneNotice names={[location.name]} />;
  const today = todayIn(location.timeZone);
  const sources = lists.ok ? lists.value.leadSources : [];
  const demo = await sampleOn();
  return (
    <form action={createLeadQuote} className="grid max-w-3xl gap-4">
      <input type="hidden" name="locationId" value={location.id} />
      <StaffNotice notice={notice} />
      <fieldset className="grid gap-3 sm:grid-cols-2">
        <legend className="mb-2 font-semibold text-[#0B162A]">Who is asking</legend>
        <label className="grid gap-1 text-sm">First name
          <input name="firstName" required maxLength={60} defaultValue={demo ? "Dana" : undefined} className={field} />
        </label>
        <label className="grid gap-1 text-sm">Last name
          <input name="lastName" maxLength={60} defaultValue={demo ? "Ruiz" : undefined} className={field} />
        </label>
        <label className="grid gap-1 text-sm">Email
          <input type="email" name="email" maxLength={200} defaultValue={demo ? "events@birdroad-realty.example" : undefined} className={field} />
        </label>
        <label className="grid gap-1 text-sm">Phone
          <input type="tel" name="phone" maxLength={40} defaultValue={demo ? "305-555-0194" : undefined} className={field} />
        </label>
        <label className="grid gap-1 text-sm sm:col-span-2">Company
          <input name="company" maxLength={120} defaultValue={demo ? "Bird Road Realty" : undefined} className={field} />
        </label>
        <p className="text-sm sm:col-span-2">An email or a phone number is needed to reply.</p>
      </fieldset>
      <fieldset className="grid gap-3 sm:grid-cols-2">
        <legend className="mb-2 font-semibold text-[#0B162A]">The event</legend>
        <label className="grid gap-1 text-sm">Date
          <input type="date" name="eventDate" min={today} defaultValue={demo ? addDays(today, 6) : undefined} className={field} />
        </label>
        <label className="grid gap-1 text-sm">Guests, about
          <input type="number" name="approximateGuests" min={1} max={100000} defaultValue={demo ? 12 : undefined} className={field} />
        </label>
        <label className="grid gap-1 text-sm">Service style
          <select name="serviceStyle" defaultValue={demo ? "drop_off" : "not_sure"} className={field}>
            <option value="not_sure">Not sure</option>
            {SERVICE_STYLES.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
          </select>
        </label>
        <label className="grid gap-1 text-sm">Budget
          <input name="budget" maxLength={60} placeholder="About $1,500" className={field} />
        </label>
        <label className="grid gap-1 text-sm sm:col-span-2">Message
          <textarea name="message" rows={4} maxLength={2000} defaultValue={demo ? "Office lunch; one guest is gluten-free." : undefined} className="rounded border border-black/15 px-2 py-1" />
        </label>
        <label className="grid gap-1 text-sm">Lead source
          <select name="source" defaultValue={demo ? "Phone" : ""} className={field}>
            <option value="">Not recorded</option>
            {sources.map((source) => <option key={source} value={source}>{source}</option>)}
          </select>
        </label>
      </fieldset>
      <button type="submit" className="btn btn-primary w-fit">Save the quote</button>
    </form>
  );
}
