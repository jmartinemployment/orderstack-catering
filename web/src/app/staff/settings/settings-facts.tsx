import { cookies } from "next/headers";
import {
  addZone,
  connectAccounting,
  disconnectAccountingAction,
  removeZone,
  saveAccountingTax,
  subscribeAccountingEventsAction,
  importEarlierCustomersAction,
  saveBusinessName,
  saveClocks,
  saveFileRetention,
  saveLocation,
  saveProposalTerms,
  saveZone,
  saveDefaultCharges,
  saveTaxCategory,
} from "@/app/staff/settings/actions";
import { LogoUpload } from "@/app/staff/settings/logo-upload";
import { DepositRules } from "@/app/staff/settings/deposit-rules";
import { OrderingSettingsForm } from "@/app/staff/settings/ordering-settings";
import { SpecialMenus } from "@/app/staff/settings/special-menus";
import { SetupChecklist } from "@/app/staff/setup-checklist";
import { ChargesEditor } from "@/app/staff/jobs/[id]/charges-editor";
import { saveAllergenList } from "@/app/staff/menu/actions";
import { saveQuoteListsAction } from "@/app/staff/settings/actions";
import { getPackDefaults, getQuoteLists, listRooms } from "@/lib/catering-jobs";
import { PackDefaultsForm, RoomsSettings } from "@/app/staff/settings/papers-settings";
import {
  listSpecialMenus,
  listItems,
  dollars,
  formatTaxPercent,
  getAccountingStatus,
  getBusinessSettings,
  getPaymentsStatus,
  getSetup,
  getTaxSettings,
  listAccountingTaxes,
  getFileRetention,
  listLocations,
  listZones,
  SERVICE_STYLES,
} from "@/lib/catering-api";
import { readSession } from "@/lib/session";
import { SheetHeading } from "@/app/staff/staff-ticket";
import { TimeZoneSelect } from "@/app/staff/time-zone-select";

export async function SettingsFacts({
  searchParams,
}: {
  searchParams: Promise<{ notice?: string | string[] }>;
}) {
  const params = await searchParams;
  const notice = typeof params.notice === "string" ? params.notice : null;
  const session = await readSession(await cookies());
  if (!session) return <p>No staff session on this request.</p>;
  const locations = await listLocations(session.accessToken);
  if (!locations.ok) {
    return <p role="alert">GeekAPI refused the location list ({locations.status}): {locations.detail}</p>;
  }
  if (locations.value.length === 0) return <p role="alert">Catering has no location.</p>;
  const [zones, retention, business, accounting, setup, payments, specials, menus, quoteLists, rooms, packDefaults] = await Promise.all([
    Promise.all(locations.value.map((location) => listZones(session.accessToken, location.id))),
    getFileRetention(session.accessToken),
    getBusinessSettings(session.accessToken),
    getAccountingStatus(session.accessToken),
    getSetup(session.accessToken),
    getPaymentsStatus(session.accessToken),
    // Sprint 5.8: each location's special menus, and its items to choose from.
    Promise.all(locations.value.map((location) => listSpecialMenus(session.accessToken, location.id))),
    Promise.all(locations.value.map((location) => listItems(session.accessToken, location.id))),
    // Sprint 7.1: lost reasons, lead sources and follow-up days.
    getQuoteLists(session.accessToken),
    // Sprint 8.4 and 8.5: party rooms and pack defaults.
    listRooms(session.accessToken),
    getPackDefaults(session.accessToken),
  ]);
  // Sprint 4.2: Settings › Tax maps each category to a Geek-Accounting tax (opening it refreshes the tax copy).
  const taxSettings = accounting.ok && accounting.value.connected ? await getTaxSettings(session.accessToken) : null;
  const taxes = accounting.ok && accounting.value.connected ? await listAccountingTaxes(session.accessToken) : null;
  return (
    <div className="flex flex-col gap-8">
      {notice ? <p role="status" className="border border-black/10 px-3 py-2 text-sm">{notice}</p> : null}
      {/* Sprint 4.6: Settings opens on the checklist until setup is done. */}
      {setup.ok && !setup.value.complete ? <SetupChecklist steps={setup.value.steps} /> : null}
      <section className="flex flex-col gap-4">
        <SheetHeading>Business</SheetHeading>
        {!business.ok ? <p role="alert">GeekAPI refused the business ({business.status}): {business.detail}</p> : (
          <>
            <form action={saveBusinessName} className="flex flex-wrap items-end gap-3">
              <label className="grid gap-1 text-sm">
                Business name
                <input name="businessName" defaultValue={business.value.name} maxLength={120} className="h-10 w-72 rounded border border-black/10 px-2" />
              </label>
              <button type="submit" className="btn btn-primary w-fit">Save name</button>
            </form>
            <LogoUpload logoUrl={business.value.logoUrl} />
            <p className="text-sm">Guests see the name and logo on the order and quote pages and on every proposal link.</p>
          </>
        )}
      </section>
      <section id="geek-accounting" className="flex flex-col gap-4">
        <SheetHeading>Geek-Accounting</SheetHeading>
        {!accounting.ok ? <p role="alert">GeekAPI refused the Geek-Accounting status ({accounting.status}): {accounting.detail}</p> : (
          !accounting.value.configured ? (
            <p className="text-sm">Geek-Accounting is not set up on GeekAPI yet, so this business cannot be connected.</p>
          ) : accounting.value.connected ? (
            <div className="flex flex-wrap items-center gap-4">
              <p className="text-sm">
                Customers and invoices go to the Geek-Accounting workspace <span className="font-semibold text-[#0B162A]">{accounting.value.orgName}</span>.
              </p>
              <form action={disconnectAccountingAction}>
                <button type="submit" className="font-semibold text-[#0B162A]">Disconnect</button>
              </form>
              {accounting.value.consentVersion != null && accounting.value.currentConsentVersion != null
                && accounting.value.consentVersion < accounting.value.currentConsentVersion ? (
                <form action={connectAccounting} className="flex w-full flex-wrap items-center gap-3 rounded border border-[#C83803]/40 p-3">
                  <p className="text-sm">
                    The owner approved the earlier, narrower access. To let catering issue and void the booking&apos;s invoices and post credit
                    notes, the owner approves again in Geek-Accounting. Until then, staff issue and void there.
                  </p>
                  <button type="submit" className="btn border border-black/15 bg-white text-[#0B162A]">Approve again in Geek-Accounting</button>
                </form>
              ) : null}
              {accounting.value.eventsOn ? (
                <p className="w-full text-sm">Changes made in Geek-Accounting show here as they happen.</p>
              ) : (
                <form action={subscribeAccountingEventsAction} className="flex w-full flex-wrap items-center gap-3">
                  <p className="text-sm">Geek-Accounting is not sending this business its changes yet.</p>
                  <button type="submit" className="font-semibold text-[#0B162A]">Turn on updates</button>
                </form>
              )}
              {accounting.value.earlierCustomers ? (
                <form action={importEarlierCustomersAction} className="flex w-full flex-wrap items-center gap-3">
                  <p className="text-sm">
                    {accounting.value.earlierCustomers} earlier {accounting.value.earlierCustomers === 1 ? "customer is" : "customers are"} not in
                    Geek-Accounting yet.
                  </p>
                  <button type="submit" className="font-semibold text-[#0B162A]">Bring them over</button>
                </form>
              ) : null}
              {taxes && !taxes.ok ? <p role="alert" className="w-full">Geek-Accounting refused the tax list ({taxes.status}): {taxes.detail}</p> : null}
              {taxes && taxes.ok ? (
                <form action={saveAccountingTax} className="flex w-full flex-wrap items-end gap-3">
                  <label className="grid gap-1 text-sm">
                    Tax on taxed jobs
                    <select name="taxId" defaultValue={accounting.value.defaultTaxId ?? ""} className="h-10 rounded border border-black/10 px-2">
                      <option value="">Not chosen</option>
                      {taxes.value.filter((tax) => tax.isActive || tax.id === accounting.value.defaultTaxId).map((tax) => (
                        <option key={tax.id} value={tax.id}>{tax.name} ({tax.rate}%)</option>
                      ))}
                    </select>
                  </label>
                  <button type="submit" className="btn btn-primary w-fit">Save tax</button>
                  {!accounting.value.defaultTaxId ? (
                    <p className="w-full text-sm">Choose a tax from your workspace. Until then a taxed job&apos;s invoice is not sent.</p>
                  ) : null}
                </form>
              ) : null}
            </div>
          ) : (
            <form action={connectAccounting} className="grid gap-2">
              <p className="text-sm">
                Connect this business to your own Geek-Accounting workspace. You approve it in Geek-Accounting, signed in as yourself, in a
                workspace you own or administer.
              </p>
              <button type="submit" className="btn btn-primary w-fit">Connect Geek-Accounting</button>
            </form>
          )
        )}
      </section>
      {/* Track P3.3: payments go through Geek-POS into the business's own PayPal account. */}
      <section id="payments" className="flex flex-col gap-4">
        <SheetHeading>Payments</SheetHeading>
        {!payments.ok ? <p role="alert">GeekAPI refused the payments status ({payments.status}): {payments.detail}</p> : (
          !payments.value.configured ? (
            <p className="text-sm">Payments are not set up on GeekAPI yet, so this business cannot take payments online.</p>
          ) : payments.value.ready ? (
            <p className="text-sm">
              Card and PayPal payments go to this business&apos;s own PayPal account through Geek-POS. To stop them, revoke Geek-Cater on the
              merchant&apos;s page in Geek-POS.
            </p>
          ) : (
            <div className="flex flex-col gap-3">
              <p className="text-sm">
                {payments.value.connected
                  ? `Geek-POS knows this business. ${payments.value.detail ?? "Connect the PayPal account to take payments."}`
                  : "Connect payments to take deposits and balances by card or PayPal into this business's own PayPal account. The owner approves Geek-Cater in Geek-POS, then connects PayPal."}
              </p>
              <form action="/settings/payments/connect" method="post" target="_blank">
                <button type="submit" className="btn btn-primary w-fit">{payments.value.connected ? "Connect PayPal" : "Connect payments"}</button>
              </form>
              <p className="text-xs">It opens in a new tab; this step turns done here as soon as PayPal says the account is ready.</p>
            </div>
          )
        )}
      </section>
      <section id="tax" className="flex flex-col gap-4">
        <SheetHeading>Tax</SheetHeading>
        {!taxSettings ? (
          <p className="text-sm">Connect Geek-Accounting first: each tax category maps to one of its taxes. Catering keeps no rates of its own.</p>
        ) : !taxSettings.ok ? (
          <p role="alert">GeekAPI refused the tax settings ({taxSettings.status}): {taxSettings.detail}</p>
        ) : (
          <>
            <p className="text-sm">
              Each category maps to a Geek-Accounting tax. A rate change is a new tax there: new lines take it from its date, and lines already
              saved keep the tax they have.
            </p>
            <ul className="border-t border-black/10">
              {taxSettings.value.categories.map((category) => (
                <li key={category.category} className="border-b border-black/10 py-2">
                  <form action={saveTaxCategory} className="flex flex-wrap items-center gap-3 text-sm">
                    <input type="hidden" name="category" value={category.category} />
                    <span className="w-56 font-semibold">{category.label}</span>
                    <select name="taxId" defaultValue={!category.mapped ? "" : category.taxId ?? "none"} className="h-10 rounded border border-black/10 px-2">
                      <option value="" disabled>Choose a tax</option>
                      <option value="none">No tax</option>
                      {taxSettings.value.taxes.filter((t) => t.isActive && !t.retiredFrom).map((t) => (
                        <option key={t.id} value={t.id}>{t.name} · {t.rate}%</option>
                      ))}
                    </select>
                    <button type="submit" className="btn border border-black/15 bg-white text-[#0B162A]">Save</button>
                    {category.mapped ? null : <span className="text-xs text-[#8a2702]">Not mapped</span>}
                  </form>
                </li>
              ))}
            </ul>
          </>
        )}
      </section>
      <section id="charges" className="flex flex-col gap-4">
        <SheetHeading>Charges</SheetHeading>
        <p className="text-sm">New jobs and quotes start with these charges; each job can change its own on its Money tab.</p>
        {business.ok ? (
          <ChargesEditor action={saveDefaultCharges} hidden={{}} charges={business.value.defaultCharges ?? null} closed={false} submitLabel="Save default charges" />
        ) : null}
      </section>
      <section id="lists" className="flex flex-col gap-4">
        <SheetHeading>Lists</SheetHeading>
        {business.ok ? (
          <form action={saveAllergenList} className="flex flex-wrap items-end gap-3">
            <label className="grid gap-1 text-sm">
              Allergens on menu items
              <select name="allergenList" defaultValue={business.value.allergenList ?? "us"} className="h-10 rounded border border-black/10 px-2">
                <option value="us">The nine US major allergens</option>
                <option value="uk_eu">The 14 UK and EU allergens</option>
              </select>
            </label>
            <button type="submit" className="btn border border-black/15 bg-white text-[#0B162A]">Save list</button>
            <p className="w-full text-sm">The menu editor offers these allergens.</p>
          </form>
        ) : null}
        {quoteLists.ok ? (
          <form action={saveQuoteListsAction} className="grid gap-4 sm:grid-cols-2">
            <label className="grid gap-1 text-sm">
              Why a quote is lost (one a line)
              <textarea name="lostReasons" rows={6} defaultValue={quoteLists.value.lostReasons.join("\n")} className="rounded border border-black/10 px-2 py-1" />
              <span>Mark lost needs one of these.</span>
            </label>
            <label className="grid gap-1 text-sm">
              Where leads come from (one a line)
              <textarea name="leadSources" rows={6} defaultValue={quoteLists.value.leadSources.join("\n")} className="rounded border border-black/10 px-2 py-1" />
              <span>New quotes choose one.</span>
            </label>
            <label className="grid gap-1 text-sm">
              Follow up a sent quote not opened after (days)
              <input type="number" name="followUpUnopenedDays" min={1} max={30} required defaultValue={quoteLists.value.followUpUnopenedDays} className="h-10 w-24 rounded border border-black/10 px-2" />
            </label>
            <label className="grid gap-1 text-sm">
              Follow up an opened quote not answered after (days)
              <input type="number" name="followUpUnansweredDays" min={1} max={30} required defaultValue={quoteLists.value.followUpUnansweredDays} className="h-10 w-24 rounded border border-black/10 px-2" />
            </label>
            <button type="submit" className="btn w-fit border border-black/15 bg-white text-[#0B162A]">Save quote lists</button>
          </form>
        ) : <p role="alert">GeekAPI refused the quote lists ({quoteLists.status}): {quoteLists.detail}</p>}
      </section>
      <section id="terms" className="flex flex-col gap-4">
        <SheetHeading>Papers</SheetHeading>
        {business.ok ? (
          <form action={saveProposalTerms} className="grid gap-3">
            <label className="grid gap-1 text-sm">
              Terms and cancellation policy
              <textarea
                name="proposalTerms"
                defaultValue={business.value.proposalTerms ?? ""}
                rows={6}
                maxLength={20000}
                className="rounded border border-black/10 px-2 py-2"
              />
            </label>
            <p className="text-sm">
              A proposal keeps the terms it was sent with. A change here applies to proposals sent from now on, never to one already sent.
            </p>
            <button type="submit" className="btn btn-primary w-fit">Save terms</button>
          </form>
        ) : null}
        <p className="font-semibold">Pack defaults</p>
        {packDefaults.ok ? <PackDefaultsForm defaults={packDefaults.value} />
          : <p role="alert">GeekAPI refused the pack defaults ({packDefaults.status}): {packDefaults.detail}</p>}
      </section>
      {locations.value.map((location, index) => {
        const zoneList = zones[index];
        return (
          <section key={location.id} id={index === 0 ? "locations" : undefined} className="flex flex-col gap-6">
            <SheetHeading>{location.name}</SheetHeading>
            {rooms.ok ? <RoomsSettings locationId={location.id} rooms={rooms.value.filter((room) => room.locationId === location.id)} />
              : <p role="alert">GeekAPI refused the rooms ({rooms.status}): {rooms.detail}</p>}
            <form action={saveLocation} className="grid gap-3">
              <input type="hidden" name="id" value={location.id} />
              <input type="hidden" name="version" value={location.version} />
              <label className="grid gap-1 text-sm">
                Time zone
                <TimeZoneSelect defaultValue={location.timeZone} />
              </label>
              {location.timeZone ? null : (
                <p role="alert" className="text-sm text-[#8C2703]">No time zone is set, so no times show for {location.name} until you choose one.</p>
              )}
              {/* Sprint 4.2: the location's own tax rate is retired; taxes come from Geek-Accounting (Settings › Tax). */}
              <input type="hidden" name="taxPercent" value={formatTaxPercent(location.taxRatePpm)} />
              <label className="grid gap-1 text-sm">
                Daily guest cap
                <input name="dailyGuestCap" defaultValue={location.dailyGuestCap ?? ""} inputMode="numeric" className="h-10 rounded border border-black/10 px-2" />
              </label>
              <label className="grid gap-1 text-sm">
                Daily job cap
                <input name="dailyJobCap" defaultValue={location.dailyJobCap ?? ""} inputMode="numeric" className="h-10 rounded border border-black/10 px-2" />
              </label>
              <label className="grid gap-1 text-sm">
                Quote reply time
                <input
                  name="quoteReplyTime"
                  defaultValue={location.quoteReplyTime ?? ""}
                  placeholder="2 business hours"
                  maxLength={60}
                  className="h-10 rounded border border-black/10 px-2"
                />
              </label>
              <p className="text-sm">
                Leave any field empty. An empty cap is not a cap, and with no reply time the quote page promises no time.
              </p>
              <button type="submit" className="btn btn-primary w-fit">Save location</button>
            </form>
            <div id={index === 0 ? "ordering" : undefined} className="grid gap-3">
              <h3 className="font-semibold text-[#0B162A]">Ordering</h3>
              <OrderingSettingsForm locationId={location.id} version={location.version} settings={location.ordering ?? null} styles={SERVICE_STYLES} />
            </div>
            <div id={index === 0 ? "special-menus" : undefined} className="grid gap-3">
              <h3 className="font-semibold text-[#0B162A]">Special menus</h3>
              {specials[index].ok && menus[index].ok ? (
                <SpecialMenus
                  locationId={location.id}
                  menus={specials[index].value}
                  items={menus[index].value.filter((i) => i.active !== false).map(({ id, name }) => ({ id, name }))}
                />
              ) : (
                <p role="alert" className="text-sm">The special menus could not be read. Reload Settings.</p>
              )}
            </div>
            <div className="grid gap-3">
              <h3 className="font-semibold text-[#0B162A]">Deposits</h3>
              <DepositRules locationId={location.id} version={location.version} rules={location.depositRules ?? []} styles={SERVICE_STYLES} />
            </div>
            <form action={saveClocks} className="grid gap-3">
              <h3 className="font-semibold text-[#0B162A]">Clocks</h3>
              <p className="text-sm">
                Staff type only the deliver-by time. Driver pickup is deliver-by minus the zone&apos;s travel, kitchen ready is driver pickup minus
                the loading buffer, and serve end is deliver-by plus the service&apos;s serve time. Leave a field empty and that clock is typed by hand.
              </p>
              <input type="hidden" name="id" value={location.id} />
              <input type="hidden" name="version" value={location.version} />
              <label className="grid gap-1 text-sm">
                Loading buffer, minutes
                <input name="loadingBufferMinutes" inputMode="numeric" defaultValue={location.loadingBufferMinutes ?? ""} className="h-10 w-40 rounded border border-black/10 px-2" />
              </label>
              <fieldset className="grid gap-2 sm:grid-cols-3">
                <legend className="text-sm font-medium">Serve time by service, minutes</legend>
                {SERVICE_STYLES.map(([style, label]) => (
                  <label key={style} className="grid gap-1 text-sm">
                    {label}
                    <input name={`serve-${style}`} inputMode="numeric" defaultValue={location.serveMinutes?.[style] ?? ""} className="h-10 rounded border border-black/10 px-2" />
                  </label>
                ))}
              </fieldset>
              <button type="submit" className="btn btn-primary w-fit">Save clocks</button>
            </form>
            <div className="flex flex-col gap-4">
              <h3 id={index === 0 ? "zones" : undefined} className="font-semibold text-[#0B162A]">Delivery zones</h3>
              {!zoneList.ok ? <p role="alert">GeekAPI refused the zones ({zoneList.status}): {zoneList.detail}</p> : null}
              {zoneList.ok && zoneList.value.length === 0 ? <p>No delivery zones are stored.</p> : null}
              {zoneList.ok && zoneList.value.length > 0 ? (
                <ul className="border-t border-black/10">
                  {zoneList.value.map((zone) => (
                    <li key={zone.id} className="flex items-baseline justify-between gap-4 border-b border-black/10 py-3">
                      <span>
                        <span className="block font-semibold text-[#0B162A]">{zone.name}</span>
                        <span className="mt-1 block text-sm">Minimum ${dollars(zone.minimumSubtotalCents)}, fee ${dollars(zone.feeCents)}</span>
                        <form action={saveZone} className="mt-2 flex flex-wrap items-end gap-2">
                          <input type="hidden" name="id" value={zone.id} />
                          <label className="grid gap-1 text-sm">
                            Travel, minutes
                            <input name="travelMinutes" inputMode="numeric" defaultValue={zone.travelMinutes ?? ""} className="h-9 w-24 rounded border border-black/10 px-2" />
                          </label>
                          <label className="grid gap-1 text-sm">
                            ZIP codes served
                            <input
                              name="postalCodes"
                              defaultValue={(zone.postalCodes ?? []).join(", ")}
                              placeholder="33131, 33130"
                              className="h-9 w-64 rounded border border-black/10 px-2"
                            />
                          </label>
                          <button type="submit" className="font-semibold text-[#0B162A]">Save zone</button>
                        </form>
                      </span>
                      <form action={removeZone}>
                        <input type="hidden" name="id" value={zone.id} />
                        <button type="submit" className="font-semibold text-[#0B162A]">Remove</button>
                      </form>
                    </li>
                  ))}
                </ul>
              ) : null}
              <form action={addZone} className="grid gap-3 sm:grid-cols-4">
                <input type="hidden" name="locationId" value={location.id} />
                <label className="grid gap-1 text-sm">
                  Name
                  <input name="name" defaultValue={session.demo ? "Pinecrest" : ""} className="h-10 rounded border border-black/10 px-2" />
                </label>
                <label className="grid gap-1 text-sm">
                  Minimum
                  <input name="minimum" inputMode="decimal" defaultValue={session.demo ? "40.00" : "0"} className="h-10 rounded border border-black/10 px-2" />
                </label>
                <label className="grid gap-1 text-sm">
                  Fee
                  <input name="fee" inputMode="decimal" defaultValue={session.demo ? "8.00" : "0"} className="h-10 rounded border border-black/10 px-2" />
                </label>
                <label className="grid gap-1 text-sm">
                  Travel, minutes
                  <input name="travelMinutes" inputMode="numeric" defaultValue={session.demo ? "25" : ""} className="h-10 rounded border border-black/10 px-2" />
                </label>
                <button type="submit" className="btn btn-primary w-fit">Add zone</button>
              </form>
            </div>
          </section>
        );
      })}
      <section className="flex flex-col gap-4">
        <SheetHeading>Files</SheetHeading>
        {!retention.ok ? <p role="alert">GeekAPI refused the file retention ({retention.status}): {retention.detail}</p> : null}
        {retention.ok ? (
          <form action={saveFileRetention} className="grid gap-3">
            <label className="grid gap-1 text-sm">
              Delete delivery photos and signatures after, in days
              <input
                name="retentionDays"
                defaultValue={retention.value.days ?? ""}
                inputMode="numeric"
                className="h-10 w-40 rounded border border-black/10 px-2"
              />
            </label>
            <p className="text-sm">
              Leave it empty to keep them forever. Menu photos and logos are never deleted by this; they go only when you replace or
              remove them.
            </p>
            <button type="submit" className="btn btn-primary w-fit">Save file retention</button>
          </form>
        ) : null}
      </section>
    </div>
  );
}
