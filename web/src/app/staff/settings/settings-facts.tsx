import Link from "next/link";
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
  saveQuoteListsAction,
  saveReminderRulesAction,
} from "@/app/staff/settings/actions";
import { LogoUpload } from "@/app/staff/settings/logo-upload";
import { DepositRules } from "@/app/staff/settings/deposit-rules";
import { OrderingSettingsForm } from "@/app/staff/settings/ordering-settings";
import { SpecialMenus } from "@/app/staff/settings/special-menus";
import { SetupChecklist } from "@/app/staff/setup-checklist";
import { ChargesEditor } from "@/app/staff/jobs/[id]/charges-editor";
import { saveAllergenList } from "@/app/staff/menu/actions";
import { getPackDefaults, getQuoteLists, listRooms } from "@/lib/catering-jobs";
import { getReminderRules } from "@/lib/catering-operations";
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
import { friendlyError } from "@/lib/user-errors";
import { Alert } from "@/components/ui/alert";
import { Card } from "@/components/ui/card";
import { cn } from "@/lib/cn";

export type SettingsTab =
  | "general"
  | "locations"
  | "ordering"
  | "billing"
  | "integrations"
  | "lists";

const TABS: { id: SettingsTab; label: string }[] = [
  { id: "general", label: "General" },
  { id: "locations", label: "Locations & Zones" },
  { id: "ordering", label: "Ordering" },
  { id: "billing", label: "Billing & Tax" },
  { id: "integrations", label: "Integrations" },
  { id: "lists", label: "Lists & Rules" },
];

function parseTab(raw: string | string[] | undefined): SettingsTab {
  const val = typeof raw === "string" ? raw : "";
  return TABS.some((t) => t.id === val) ? (val as SettingsTab) : "general";
}

export async function SettingsFacts({
  searchParams,
}: {
  searchParams: Promise<{ notice?: string | string[]; tab?: string | string[] }>;
}) {
  const params = await searchParams;
  const notice = typeof params.notice === "string" ? params.notice : null;
  const activeTab = parseTab(params.tab);
  const session = await readSession(await cookies());
  if (!session) return <Alert tone="warn">Sign in to manage portal settings.</Alert>;

  const locations = await listLocations(session.accessToken);
  if (!locations.ok) {
    return <Alert tone="error">{friendlyError(locations.status, "load locations", locations.detail)}</Alert>;
  }
  if (locations.value.length === 0) {
    return <Alert tone="warn">This portal does not have a location configured yet.</Alert>;
  }

  const [zones, retention, business, accounting, setup, payments, specials, menus, quoteLists, rooms, packDefaults, reminders] =
    await Promise.all([
      Promise.all(locations.value.map((location) => listZones(session.accessToken, location.id))),
      getFileRetention(session.accessToken),
      getBusinessSettings(session.accessToken),
      getAccountingStatus(session.accessToken),
      getSetup(session.accessToken),
      getPaymentsStatus(session.accessToken),
      Promise.all(locations.value.map((location) => listSpecialMenus(session.accessToken, location.id))),
      Promise.all(locations.value.map((location) => listItems(session.accessToken, location.id))),
      getQuoteLists(session.accessToken),
      listRooms(session.accessToken),
      getPackDefaults(session.accessToken),
      getReminderRules(session.accessToken),
    ]);

  const taxSettings = accounting.ok && accounting.value.connected ? await getTaxSettings(session.accessToken) : null;
  const taxes = accounting.ok && accounting.value.connected ? await listAccountingTaxes(session.accessToken) : null;

  return (
    <div className="flex flex-col gap-6">
      {notice ? <Alert tone="info">{notice}</Alert> : null}
      {setup.ok && !setup.value.complete ? <SetupChecklist steps={setup.value.steps} /> : null}

      <nav aria-label="Settings sections" className="flex flex-wrap gap-1 border-b border-[var(--line)] pb-2">
        {TABS.map((tab) => {
          const current = tab.id === activeTab;
          return (
            <Link
              key={tab.id}
              href={`/settings?tab=${tab.id}`}
              aria-current={current ? "page" : undefined}
              className={cn(
                "rounded px-3 py-2 text-sm font-medium no-underline transition-colors",
                current
                  ? "bg-[#C83803] text-white"
                  : "text-[var(--ink-soft)] hover:bg-[var(--surface-hover)] hover:text-[var(--ink)]",
              )}
            >
              {tab.label}
            </Link>
          );
        })}
      </nav>

      {activeTab === "general" ? (
        <div className="flex flex-col gap-6">
          <Card className="p-6 flex flex-col gap-4">
            <SheetHeading>Business profile</SheetHeading>
            {!business.ok ? (
              <Alert tone="error">{friendlyError(business.status, "load business profile", business.detail)}</Alert>
            ) : (
              <>
                <form action={saveBusinessName} className="flex flex-wrap items-end gap-3">
                  <label className="grid gap-1 text-sm">
                    Business name
                    <input
                      name="businessName"
                      defaultValue={business.value.name}
                      maxLength={120}
                      className="h-10 w-72 rounded border border-[var(--line)] px-3"
                    />
                  </label>
                  <button type="submit" className="btn btn-primary w-fit">Save name</button>
                </form>
                <LogoUpload logoUrl={business.value.logoUrl} />
                <p className="text-sm text-[var(--ink-soft)]">
                  Clients see the business name and logo on your portal, order checkout, quote requests, and proposal links.
                </p>
              </>
            )}
          </Card>

          <Card id="terms" className="p-6 flex flex-col gap-4">
            <SheetHeading>Proposal terms &amp; papers</SheetHeading>
            {business.ok ? (
              <form action={saveProposalTerms} className="grid gap-3">
                <label className="grid gap-1 text-sm">
                  Terms and cancellation policy
                  <textarea
                    name="proposalTerms"
                    defaultValue={business.value.proposalTerms ?? ""}
                    rows={6}
                    maxLength={20000}
                    className="rounded border border-[var(--line)] px-3 py-2"
                  />
                </label>
                <p className="text-sm text-[var(--ink-soft)]">
                  A proposal keeps the terms it was sent with. Changes here apply to future proposals.
                </p>
                <button type="submit" className="btn btn-primary w-fit">Save terms</button>
              </form>
            ) : null}
            <p className="pt-2 font-semibold">Pack defaults</p>
            {packDefaults.ok ? (
              <PackDefaultsForm defaults={packDefaults.value} />
            ) : (
              <Alert tone="error">{friendlyError(packDefaults.status, "load pack defaults", packDefaults.detail)}</Alert>
            )}
          </Card>

          <Card className="p-6 flex flex-col gap-4">
            <SheetHeading>File retention</SheetHeading>
            {!retention.ok ? (
              <Alert tone="error">{friendlyError(retention.status, "load file retention", retention.detail)}</Alert>
            ) : (
              <form action={saveFileRetention} className="grid gap-3">
                <label className="grid gap-1 text-sm">
                  Delete delivery photos and signatures after (days)
                  <input
                    name="retentionDays"
                    defaultValue={retention.value.days ?? ""}
                    inputMode="numeric"
                    className="h-10 w-40 rounded border border-[var(--line)] px-3"
                  />
                </label>
                <p className="text-sm text-[var(--ink-soft)]">
                  Leave empty to keep proof-of-delivery files indefinitely. Menu photos and logos are never auto-deleted.
                </p>
                <button type="submit" className="btn btn-primary w-fit">Save file retention</button>
              </form>
            )}
          </Card>
        </div>
      ) : null}

      {activeTab === "locations" ? (
        <div className="flex flex-col gap-6">
          {locations.value.map((location, index) => {
            const zoneList = zones[index];
            return (
              <Card key={location.id} id={index === 0 ? "locations" : undefined} className="p-6 flex flex-col gap-6">
                <SheetHeading>{location.name}</SheetHeading>
                {rooms.ok ? (
                  <RoomsSettings
                    locationId={location.id}
                    rooms={rooms.value.filter((room) => room.locationId === location.id)}
                  />
                ) : (
                  <Alert tone="error">{friendlyError(rooms.status, "load rooms", rooms.detail)}</Alert>
                )}

                <form action={saveLocation} className="grid gap-3">
                  <input type="hidden" name="id" value={location.id} />
                  <input type="hidden" name="version" value={location.version} />
                  <label className="grid gap-1 text-sm">
                    Time zone
                    <TimeZoneSelect defaultValue={location.timeZone} />
                  </label>
                  {location.timeZone ? null : (
                    <Alert tone="warn">
                      No time zone is set for {location.name}. Choose one so service times display accurately.
                    </Alert>
                  )}
                  <input type="hidden" name="taxPercent" value={formatTaxPercent(location.taxRatePpm)} />
                  <div className="grid gap-3 sm:grid-cols-3">
                    <label className="grid gap-1 text-sm">
                      Daily guest cap
                      <input
                        name="dailyGuestCap"
                        defaultValue={location.dailyGuestCap ?? ""}
                        inputMode="numeric"
                        className="h-10 rounded border border-[var(--line)] px-3"
                      />
                    </label>
                    <label className="grid gap-1 text-sm">
                      Daily job cap
                      <input
                        name="dailyJobCap"
                        defaultValue={location.dailyJobCap ?? ""}
                        inputMode="numeric"
                        className="h-10 rounded border border-[var(--line)] px-3"
                      />
                    </label>
                    <label className="grid gap-1 text-sm">
                      Quote reply time
                      <input
                        name="quoteReplyTime"
                        defaultValue={location.quoteReplyTime ?? ""}
                        placeholder="2 business hours"
                        maxLength={60}
                        className="h-10 rounded border border-[var(--line)] px-3"
                      />
                    </label>
                  </div>
                  <p className="text-sm text-[var(--ink-soft)]">
                    Leave caps empty for unlimited capacity; leave reply time empty to hide response promises on quote forms.
                  </p>
                  <button type="submit" className="btn btn-primary w-fit">Save location</button>
                </form>

                <form action={saveClocks} className="grid gap-3 border-t border-[var(--line)] pt-5">
                  <h3 className="font-semibold text-[var(--ink)]">Production clocks</h3>
                  <p className="text-sm text-[var(--ink-soft)]">
                    Staff enter only the deliver-by time. Driver pickup subtracts zone travel, kitchen ready subtracts loading buffer,
                    and serve end adds service duration.
                  </p>
                  <input type="hidden" name="id" value={location.id} />
                  <input type="hidden" name="version" value={location.version} />
                  <label className="grid gap-1 text-sm">
                    Loading buffer (minutes)
                    <input
                      name="loadingBufferMinutes"
                      inputMode="numeric"
                      defaultValue={location.loadingBufferMinutes ?? ""}
                      className="h-10 w-40 rounded border border-[var(--line)] px-3"
                    />
                  </label>
                  <fieldset className="grid gap-2 sm:grid-cols-3">
                    <legend className="text-sm font-medium">Serve time by service (minutes)</legend>
                    {SERVICE_STYLES.map(([style, label]) => (
                      <label key={style} className="grid gap-1 text-sm">
                        {label}
                        <input
                          name={`serve-${style}`}
                          inputMode="numeric"
                          defaultValue={location.serveMinutes?.[style] ?? ""}
                          className="h-10 rounded border border-[var(--line)] px-3"
                        />
                      </label>
                    ))}
                  </fieldset>
                  <button type="submit" className="btn btn-primary w-fit">Save clocks</button>
                </form>

                <div className="flex flex-col gap-4 border-t border-[var(--line)] pt-5">
                  <h3 id={index === 0 ? "zones" : undefined} className="font-semibold text-[var(--ink)]">Delivery zones</h3>
                  {!zoneList.ok ? (
                    <Alert tone="error">{friendlyError(zoneList.status, "load delivery zones", zoneList.detail)}</Alert>
                  ) : null}
                  {zoneList.ok && zoneList.value.length === 0 ? (
                    <p className="text-sm text-[var(--ink-soft)]">No delivery zones are configured yet.</p>
                  ) : null}
                  {zoneList.ok && zoneList.value.length > 0 ? (
                    <ul className="border-t border-[var(--line)]">
                      {zoneList.value.map((zone) => (
                        <li key={zone.id} className="flex flex-wrap items-baseline justify-between gap-4 border-b border-[var(--line)] py-3">
                          <span>
                            <span className="block font-semibold text-[var(--ink)]">{zone.name}</span>
                            <span className="mt-1 block text-sm text-[var(--ink-soft)]">
                              Minimum ${dollars(zone.minimumSubtotalCents)}, fee ${dollars(zone.feeCents)}
                            </span>
                            <form action={saveZone} className="mt-2 flex flex-wrap items-end gap-2">
                              <input type="hidden" name="id" value={zone.id} />
                              <label className="grid gap-1 text-sm">
                                Travel (min)
                                <input
                                  name="travelMinutes"
                                  inputMode="numeric"
                                  defaultValue={zone.travelMinutes ?? ""}
                                  className="h-9 w-24 rounded border border-[var(--line)] px-2"
                                />
                              </label>
                              <label className="grid gap-1 text-sm">
                                ZIP codes served
                                <input
                                  name="postalCodes"
                                  defaultValue={(zone.postalCodes ?? []).join(", ")}
                                  placeholder="33131, 33130"
                                  className="h-9 w-64 rounded border border-[var(--line)] px-2"
                                />
                              </label>
                              <button type="submit" className="btn border border-[var(--line)] bg-[var(--surface-alt)] text-[var(--ink)]">
                                Save zone
                              </button>
                            </form>
                          </span>
                          <form action={removeZone}>
                            <input type="hidden" name="id" value={zone.id} />
                            <button type="submit" className="text-sm font-semibold text-[#ff9473] hover:underline">
                              Remove
                            </button>
                          </form>
                        </li>
                      ))}
                    </ul>
                  ) : null}
                  <form action={addZone} className="grid gap-3 sm:grid-cols-4">
                    <input type="hidden" name="locationId" value={location.id} />
                    <label className="grid gap-1 text-sm">
                      Name
                      <input
                        name="name"
                        defaultValue={session.demo ? "Pinecrest" : ""}
                        className="h-10 rounded border border-[var(--line)] px-3"
                      />
                    </label>
                    <label className="grid gap-1 text-sm">
                      Minimum ($)
                      <input
                        name="minimum"
                        inputMode="decimal"
                        defaultValue={session.demo ? "40.00" : "0"}
                        className="h-10 rounded border border-[var(--line)] px-3"
                      />
                    </label>
                    <label className="grid gap-1 text-sm">
                      Fee ($)
                      <input
                        name="fee"
                        inputMode="decimal"
                        defaultValue={session.demo ? "8.00" : "0"}
                        className="h-10 rounded border border-[var(--line)] px-3"
                      />
                    </label>
                    <label className="grid gap-1 text-sm">
                      Travel (min)
                      <input
                        name="travelMinutes"
                        inputMode="numeric"
                        defaultValue={session.demo ? "25" : ""}
                        className="h-10 rounded border border-[var(--line)] px-3"
                      />
                    </label>
                    <button type="submit" className="btn btn-primary w-fit">Add zone</button>
                  </form>
                </div>
              </Card>
            );
          })}
        </div>
      ) : null}

      {activeTab === "ordering" ? (
        <div className="flex flex-col gap-6">
          {locations.value.map((location, index) => (
            <Card key={location.id} className="p-6 flex flex-col gap-6">
              <SheetHeading>{location.name}</SheetHeading>
              <div id={index === 0 ? "ordering" : undefined} className="grid gap-3">
                <h3 className="font-semibold text-[var(--ink)]">Online ordering rules</h3>
                <OrderingSettingsForm
                  locationId={location.id}
                  version={location.version}
                  settings={location.ordering ?? null}
                  styles={SERVICE_STYLES}
                />
              </div>
              <div id={index === 0 ? "special-menus" : undefined} className="grid gap-3 border-t border-[var(--line)] pt-5">
                <h3 className="font-semibold text-[var(--ink)]">Special menus</h3>
                {specials[index].ok && menus[index].ok ? (
                  <SpecialMenus
                    locationId={location.id}
                    menus={specials[index].value}
                    items={menus[index].value
                      .filter((i) => i.active !== false)
                      .map(({ id, name }) => ({ id, name }))}
                  />
                ) : (
                  <Alert tone="error">The special menus could not be loaded. Reload Settings to try again.</Alert>
                )}
              </div>
            </Card>
          ))}
        </div>
      ) : null}

      {activeTab === "billing" ? (
        <div className="flex flex-col gap-6">
          <Card id="tax" className="p-6 flex flex-col gap-4">
            <SheetHeading>Tax mapping</SheetHeading>
            {!taxSettings ? (
              <p className="text-sm text-[var(--ink-soft)]">
                Connect Geek-Accounting in the Integrations tab first. Each tax category maps to one of your accounting taxes.
              </p>
            ) : !taxSettings.ok ? (
              <Alert tone="error">{friendlyError(taxSettings.status, "load tax settings", taxSettings.detail)}</Alert>
            ) : (
              <>
                <p className="text-sm text-[var(--ink-soft)]">
                  Each category maps to a Geek-Accounting tax. Rate changes create a new tax in accounting while keeping saved lines intact.
                </p>
                <ul className="border-t border-[var(--line)]">
                  {taxSettings.value.categories.map((category) => (
                    <li key={category.category} className="border-b border-[var(--line)] py-2">
                      <form action={saveTaxCategory} className="flex flex-wrap items-center gap-3 text-sm">
                        <input type="hidden" name="category" value={category.category} />
                        <span className="w-56 font-semibold">{category.label}</span>
                        <select
                          name="taxId"
                          defaultValue={!category.mapped ? "" : category.taxId ?? "none"}
                          className="h-10 rounded border border-[var(--line)] px-2"
                        >
                          <option value="" disabled>Choose a tax</option>
                          <option value="none">No tax</option>
                          {taxSettings.value.taxes
                            .filter((t) => t.isActive && !t.retiredFrom)
                            .map((t) => (
                              <option key={t.id} value={t.id}>
                                {t.name} ({t.rate}%)
                              </option>
                            ))}
                        </select>
                        <button type="submit" className="btn border border-[var(--line)] bg-[var(--surface-alt)] text-[var(--ink)]">
                          Save
                        </button>
                        {category.mapped ? null : <span className="text-xs text-[#ff9473]">Not mapped</span>}
                      </form>
                    </li>
                  ))}
                </ul>
              </>
            )}
          </Card>

          <Card id="charges" className="p-6 flex flex-col gap-4">
            <SheetHeading>Default charges</SheetHeading>
            <p className="text-sm text-[var(--ink-soft)]">
              New jobs and quotes start with these charges; each job can override them on its Money tab.
            </p>
            {business.ok ? (
              <ChargesEditor
                action={saveDefaultCharges}
                hidden={{}}
                charges={business.value.defaultCharges ?? null}
                closed={false}
                submitLabel="Save default charges"
              />
            ) : null}
          </Card>

          {locations.value.map((location) => (
            <Card key={location.id} className="p-6 flex flex-col gap-3">
              <SheetHeading>Deposits ({location.name})</SheetHeading>
              <DepositRules
                locationId={location.id}
                version={location.version}
                rules={location.depositRules ?? []}
                styles={SERVICE_STYLES}
              />
            </Card>
          ))}
        </div>
      ) : null}

      {activeTab === "integrations" ? (
        <div className="flex flex-col gap-6">
          <Card id="geek-accounting" className="p-6 flex flex-col gap-4">
            <SheetHeading>Geek-Accounting</SheetHeading>
            {!accounting.ok ? (
              <Alert tone="error">{friendlyError(accounting.status, "load Geek-Accounting status", accounting.detail)}</Alert>
            ) : !accounting.value.configured ? (
              <p className="text-sm text-[var(--ink-soft)]">
                Geek-Accounting integration is not configured on this environment yet.
              </p>
            ) : accounting.value.connected ? (
              <div className="flex flex-wrap items-center gap-4">
                <p className="text-sm">
                  Customers, invoices, and supplier bills sync with{" "}
                  <span className="font-semibold text-[var(--ink)]">{accounting.value.orgName}</span>.
                </p>
                <form action={disconnectAccountingAction}>
                  <button type="submit" className="text-sm font-semibold text-[#ff9473] hover:underline">
                    Disconnect
                  </button>
                </form>
                {accounting.value.consentVersion != null &&
                accounting.value.currentConsentVersion != null &&
                accounting.value.consentVersion < accounting.value.currentConsentVersion ? (
                  <form action={connectAccounting} className="flex w-full flex-wrap items-center gap-3 rounded border border-[#C83803]/40 p-3">
                    <p className="text-sm">
                      Approve updated accounting permissions so catering can issue and void booking invoices and post credit notes.
                    </p>
                    <button type="submit" className="btn btn-primary">Approve again in Geek-Accounting</button>
                  </form>
                ) : null}
                {accounting.value.eventsOn ? (
                  <p className="w-full text-sm text-[var(--ink-soft)]">
                    Live accounting updates are active for this workspace.
                  </p>
                ) : (
                  <form action={subscribeAccountingEventsAction} className="flex w-full flex-wrap items-center gap-3">
                    <p className="text-sm text-[var(--ink-soft)]">Live accounting change webhooks are not active yet.</p>
                    <button type="submit" className="btn border border-[var(--line)] bg-[var(--surface-alt)] text-[var(--ink)]">
                      Turn on updates
                    </button>
                  </form>
                )}
                {accounting.value.earlierCustomers ? (
                  <form action={importEarlierCustomersAction} className="flex w-full flex-wrap items-center gap-3">
                    <p className="text-sm">
                      {accounting.value.earlierCustomers} earlier{" "}
                      {accounting.value.earlierCustomers === 1 ? "customer is" : "customers are"} not in Geek-Accounting yet.
                    </p>
                    <button type="submit" className="btn border border-[var(--line)] bg-[var(--surface-alt)] text-[var(--ink)]">
                      Bring them over
                    </button>
                  </form>
                ) : null}
                {taxes && !taxes.ok ? (
                  <Alert tone="error">{friendlyError(taxes.status, "load accounting taxes", taxes.detail)}</Alert>
                ) : null}
                {taxes && taxes.ok ? (
                  <form action={saveAccountingTax} className="flex w-full flex-wrap items-end gap-3">
                    <label className="grid gap-1 text-sm">
                      Default tax on taxed jobs
                      <select
                        name="taxId"
                        defaultValue={accounting.value.defaultTaxId ?? ""}
                        className="h-10 rounded border border-[var(--line)] px-2"
                      >
                        <option value="">Not chosen</option>
                        {taxes.value
                          .filter((tax) => tax.isActive || tax.id === accounting.value.defaultTaxId)
                          .map((tax) => (
                            <option key={tax.id} value={tax.id}>
                              {tax.name} ({tax.rate}%)
                            </option>
                          ))}
                      </select>
                    </label>
                    <button type="submit" className="btn btn-primary w-fit">Save tax</button>
                    {!accounting.value.defaultTaxId ? (
                      <p className="w-full text-sm text-[var(--ink-soft)]">
                        Choose a default tax from your workspace before sending taxed invoices.
                      </p>
                    ) : null}
                  </form>
                ) : null}
              </div>
            ) : (
              <form action={connectAccounting} className="grid gap-2">
                <p className="text-sm text-[var(--ink-soft)]">
                  Connect this portal to your Geek-Accounting workspace to sync customers, invoices, taxes, and supplier bills.
                </p>
                <button type="submit" className="btn btn-primary w-fit">Connect Geek-Accounting</button>
              </form>
            )}
          </Card>

          <Card id="payments" className="p-6 flex flex-col gap-4">
            <SheetHeading>Online payments (Geek-POS)</SheetHeading>
            {!payments.ok ? (
              <Alert tone="error">{friendlyError(payments.status, "load payments status", payments.detail)}</Alert>
            ) : !payments.value.configured ? (
              <p className="text-sm text-[var(--ink-soft)]">
                Online payments are not configured on this environment yet.
              </p>
            ) : payments.value.ready ? (
              <p className="text-sm text-[var(--ink-soft)]">
                Card and PayPal payments route directly into your PayPal account through Geek-POS. To disconnect, revoke
                Geek-Cater from your merchant console in Geek-POS.
              </p>
            ) : (
              <div className="flex flex-col gap-3">
                <p className="text-sm text-[var(--ink-soft)]">
                  {payments.value.connected
                    ? `Your merchant profile is linked. ${payments.value.detail ?? "Complete PayPal onboarding to accept online payments."}`
                    : "Connect Geek-POS to accept deposits and balance payments by card or PayPal directly into your business account."}
                </p>
                <form action="/settings/payments/connect" method="post" target="_blank">
                  <button type="submit" className="btn btn-primary w-fit">
                    {payments.value.connected ? "Connect PayPal" : "Connect payments"}
                  </button>
                </form>
                <p className="text-xs text-[var(--ink-soft)]">
                  Opens in a new tab. Status updates automatically once PayPal onboarding finishes.
                </p>
              </div>
            )}
          </Card>
        </div>
      ) : null}

      {activeTab === "lists" ? (
        <div className="flex flex-col gap-6">
          <Card id="lists" className="p-6 flex flex-col gap-5">
            <SheetHeading>Allergens &amp; quote lists</SheetHeading>
            {business.ok ? (
              <form action={saveAllergenList} className="flex flex-wrap items-end gap-3">
                <label className="grid gap-1 text-sm">
                  Allergen standard on menu items
                  <select
                    name="allergenList"
                    defaultValue={business.value.allergenList ?? "us"}
                    className="h-10 rounded border border-[var(--line)] px-3"
                  >
                    <option value="us">The nine US major allergens</option>
                    <option value="uk_eu">The 14 UK and EU allergens</option>
                  </select>
                </label>
                <button type="submit" className="btn btn-primary w-fit">Save allergen standard</button>
              </form>
            ) : null}

            {quoteLists.ok ? (
              <form action={saveQuoteListsAction} className="grid gap-4 border-t border-[var(--line)] pt-5 sm:grid-cols-2">
                <label className="grid gap-1 text-sm">
                  Why a quote is lost (one per line)
                  <textarea
                    name="lostReasons"
                    rows={6}
                    defaultValue={quoteLists.value.lostReasons.join("\n")}
                    className="rounded border border-[var(--line)] px-3 py-2"
                  />
                </label>
                <label className="grid gap-1 text-sm">
                  Lead sources (one per line)
                  <textarea
                    name="leadSources"
                    rows={6}
                    defaultValue={quoteLists.value.leadSources.join("\n")}
                    className="rounded border border-[var(--line)] px-3 py-2"
                  />
                </label>
                <label className="grid gap-1 text-sm">
                  Follow up sent quote not opened after (days)
                  <input
                    type="number"
                    name="followUpUnopenedDays"
                    min={1}
                    max={30}
                    required
                    defaultValue={quoteLists.value.followUpUnopenedDays}
                    className="h-10 w-24 rounded border border-[var(--line)] px-3"
                  />
                </label>
                <label className="grid gap-1 text-sm">
                  Follow up opened quote not answered after (days)
                  <input
                    type="number"
                    name="followUpUnansweredDays"
                    min={1}
                    max={30}
                    required
                    defaultValue={quoteLists.value.followUpUnansweredDays}
                    className="h-10 w-24 rounded border border-[var(--line)] px-3"
                  />
                </label>
                <button type="submit" className="btn btn-primary w-fit">Save quote lists</button>
              </form>
            ) : (
              <Alert tone="error">{friendlyError(quoteLists.status, "load quote lists", quoteLists.detail)}</Alert>
            )}
          </Card>

          <Card id="reminders" className="p-6 flex flex-col gap-4">
            <SheetHeading>Automated client reminders</SheetHeading>
            <p className="text-sm text-[var(--ink-soft)]">
              Scheduled reminders fire automatically for upcoming jobs without manual chasing.
            </p>
            {reminders.ok ? (
              <form action={saveReminderRulesAction} className="grid gap-4 sm:grid-cols-2">
                <label className="flex items-center gap-2 text-sm font-medium sm:col-span-2">
                  <input
                    type="checkbox"
                    name="enabled"
                    defaultChecked={reminders.value.enabled}
                    className="h-4 w-4"
                  />
                  Enable automated headcount, deposit, event-eve, and post-event reminders
                </label>
                <label className="grid gap-1 text-sm">
                  Headcount confirmation (hours before event)
                  <input
                    type="number"
                    name="headcountHoursBefore"
                    min={12}
                    max={336}
                    required
                    defaultValue={reminders.value.headcountHoursBefore}
                    className="h-10 w-32 rounded border border-[var(--line)] px-3"
                  />
                </label>
                <label className="grid gap-1 text-sm">
                  Deposit due reminder (days before event)
                  <input
                    type="number"
                    name="depositDaysBefore"
                    min={1}
                    max={90}
                    required
                    defaultValue={reminders.value.depositDaysBefore}
                    className="h-10 w-32 rounded border border-[var(--line)] px-3"
                  />
                </label>
                <label className="grid gap-1 text-sm">
                  Event-eve arrival check (hours before event)
                  <input
                    type="number"
                    name="eventEveHoursBefore"
                    min={4}
                    max={168}
                    required
                    defaultValue={reminders.value.eventEveHoursBefore}
                    className="h-10 w-32 rounded border border-[var(--line)] px-3"
                  />
                </label>
                <label className="grid gap-1 text-sm">
                  Post-event thank-you &amp; feedback (hours after serve end)
                  <input
                    type="number"
                    name="postEventHoursAfter"
                    min={4}
                    max={168}
                    required
                    defaultValue={reminders.value.postEventHoursAfter}
                    className="h-10 w-32 rounded border border-[var(--line)] px-3"
                  />
                </label>
                <div className="sm:col-span-2">
                  <button type="submit" className="btn btn-primary w-fit">Save reminder rules</button>
                </div>
              </form>
            ) : (
              <Alert tone="error">{friendlyError(reminders.status, "load reminder rules", reminders.detail)}</Alert>
            )}
          </Card>
        </div>
      ) : null}
    </div>
  );
}
