import type { CateringDeliveryZone, CateringItem, CateringLocation } from "@/lib/catering-api";
import type { CateringJob, CateringLine, CateringQuote, CateringQuoteSummary } from "@/lib/catering-jobs";
import type { CateringCustomer, CateringDocumentInfo, CateringJobMoney } from "@/lib/catering-ledger";
import type { CateringDriverStop, CateringKitchenStop, CateringKitchenTask, CateringRecipe, CateringStation } from "@/lib/catering-production";
import { fromLocalInput, localDay, todayIn } from "@/lib/local-time";

const DEMO_ZONE = "America/New_York";
import { taipaDemo } from "@/lib/taipa-demo";

const locations: CateringLocation[] = taipaDemo.locations.map((location) => ({
  id: location.id,
  name: location.name,
  taxRatePpm: location.taxRatePpm && location.taxRatePpm > 0 ? location.taxRatePpm : 70000,
  dailyGuestCap: location.name.includes("West") ? 200 : 120,
  version: 1,
  timeZone: DEMO_ZONE,
  loadingBufferMinutes: 15,
  serveMinutes: { pickup: 30, drop_off: 90, buffet: 120, plated: 150, on_site: 180, party_room: 180 },
  quoteReplyTime: "2 business hours",
}));

const locationName = new Map(locations.map((location) => [location.id, location.name]));
const westId = taipaDemo.locations.find((location) => location.name.includes("West"))?.id ?? taipaDemo.locations[0].id;
const downtownId = taipaDemo.locations.find((location) => location.name.includes("Downtown"))?.id ?? westId;

function downtownItemId(id: string): string {
  return `${id.slice(0, 14)}a${id.slice(15)}`;
}

type MenuCard = { id: string; locationId: string; name: string; category: string; unitPriceCents: number };

const westCards: MenuCard[] = taipaDemo.items
  .filter((item) => item.name.trim().length > 0 && item.unitPriceCents > 0)
  .map((item) => ({
    id: item.id,
    locationId: item.locationId,
    name: item.name,
    category: item.category,
    unitPriceCents: item.unitPriceCents,
  }));

const menuCards: MenuCard[] = [
  ...westCards,
  ...westCards.map((item) => ({ ...item, id: downtownItemId(item.id), locationId: downtownId })),
];

function isDrink(category: string): boolean {
  return /wine|beer|caf|t[eé]|cocktail|soda|tea|h2o/i.test(category);
}

const items: CateringItem[] = menuCards.map((item) => ({
  id: item.id,
  locationId: item.locationId,
  name: item.name,
  pricingMode: "per_person",
  servings: isDrink(item.category) ? 1 : 4,
  leadTimeMinutes: isDrink(item.category) ? 5 : 20,
  minQty: 1,
  maxQty: isDrink(item.category) ? 24 : 12,
  unitPriceCents: item.unitPriceCents,
  version: 1,
  category: item.category,
  allergens: [],
  dietaryTags: [],
  onStorefront: true,
  active: true,
}));

/** The demo's made-up customers, as Geek-Accounting would hold them (P2.3). Never the Taipa restaurants. */
function customer(
  id: string,
  name: string,
  email: string,
  terms: string,
  contact: { name: string; phone: string; role?: string },
  settings: Partial<CateringCustomer["settings"]>,
): CateringCustomer {
  return {
    id,
    name,
    email,
    phone: null,
    terms,
    creditLimitCents: null,
    archived: false,
    settings: {
      taxExempt: false,
      taxCertificate: null,
      taxCertificateExpiresOn: null,
      poRequired: false,
      costCenterRequired: false,
      payLater: false,
      defaultDeliveryNotes: null,
      ...settings,
    },
    contacts: [{ id: `${id.replace("cus_", "cont_")}_1`, name: contact.name, email, phone: contact.phone, isPrimary: true, isBillTo: true, role: contact.role ?? null }],
  };
}

const accounts: CateringCustomer[] = [
  customer("cus_demo_westchester", "Westchester Dental Group", "office@westchester-dental.example", "Due when the table closes.",
    { name: "Marisol Vega", phone: "305-555-0148", role: "Office manager" }, { payLater: true, defaultDeliveryNotes: "Front desk, suite 200." }),
  customer("cus_demo_hammocks", "Hammocks Youth Soccer", "team@hammocks-soccer.example", "Paid when the order is placed.",
    { name: "Daniel Okafor", phone: "305-555-0171", role: "Team parent" }, {}),
  customer("cus_demo_birdroad", "Bird Road Realty", "events@birdroad-realty.example", "Paid before the driver leaves.",
    { name: "Priya Raman", phone: "305-555-0194", role: "Events coordinator" },
    { taxExempt: true, taxCertificate: "FL-12-44821", taxCertificateExpiresOn: "2027-12-31", poRequired: true }),
  customer("cus_demo_brickell_law", "Brickell Law Partners", "events@brickell-law.example", "Due when the table closes.",
    { name: "Tomás Herrera", phone: "305-555-0133", role: "Office manager" }, { costCenterRequired: true }),
];
// One person, two customers (Sprint 2.2): Westchester's office manager also orders for the youth soccer club she coaches.
accounts[1].contacts.push({ ...accounts[0].contacts[0], isPrimary: false, isBillTo: false, role: "Coach" });

const zones: CateringDeliveryZone[] = [
  { id: "b1111111-1111-4111-8111-111111111111", locationId: westId, name: "Westchester", minimumSubtotalCents: 2500, feeCents: 500, travelMinutes: 20, postalCodes: ["33155", "33165", "33174"] },
  { id: "b2222222-2222-4222-8222-222222222222", locationId: westId, name: "The Hammocks", minimumSubtotalCents: 4000, feeCents: 800, travelMinutes: 30, postalCodes: ["33196"] },
  { id: "b3333333-3333-4333-8333-333333333333", locationId: downtownId, name: "Brickell", minimumSubtotalCents: 2500, feeCents: 500, travelMinutes: 15, postalCodes: ["33129", "33130", "33131"] },
  { id: "b4444444-4444-4444-8444-444444444444", locationId: downtownId, name: "Coconut Grove", minimumSubtotalCents: 4000, feeCents: 800, travelMinutes: 25, postalCodes: ["33133"] },
];

/** A demo clock: <paramref name="offset"/> days from today in Miami, at <paramref name="clock"/> Miami time. */
function dayStamp(offset: number, clock: string): string {
  const [year, month, date] = todayIn(DEMO_ZONE).split("-").map(Number);
  const day = new Date(Date.UTC(year, month - 1, date + offset)).toISOString().slice(0, 10);
  return fromLocalInput(`${day}T${clock}`, DEMO_ZONE)!;
}

function shiftClock(clock: string, minutes: number): string {
  const [hour, minute] = clock.split(":").map(Number);
  const total = (hour * 60 + minute + minutes + 1440) % 1440;
  return `${String(Math.floor(total / 60)).padStart(2, "0")}:${String(total % 60).padStart(2, "0")}`;
}

function serviceStyle(type: string): string {
  if (type === "delivery") return "drop_off";
  if (type === "pickup" || type === "takeout") return "pickup";
  return "on_site";
}

function jobStatus(status: string): string {
  if (status === "cancelled") return "cancelled";
  if (status === "preparing") return "in_production";
  if (status === "ready") return "out_for_delivery";
  if (status === "pending") return "draft";
  return "confirmed";
}

function guests(lines: readonly { quantity: number; drink: boolean }[]): number {
  const food = lines.filter((line) => !line.drink).reduce((sum, line) => sum + line.quantity, 0);
  if (food > 0) return food;
  const drinks = lines.reduce((sum, line) => sum + line.quantity, 0);
  return Math.max(1, drinks);
}

function taxNote(locationId: string, exempt: boolean): string {
  if (exempt) return "Tax-exempt certificate FL-12-44821 is current.";
  const ppm = locations.find((location) => location.id === locationId)?.taxRatePpm;
  if (ppm == null || ppm <= 0) return "No tax rate is set for this location.";
  const percent = (ppm / 10000).toFixed(3).replace(/0+$/, "").replace(/\.$/, "");
  return `Location tax ${percent}%.`;
}

const dietaryChoices = ["No raw onion.", "Gluten-free starch.", "Extra lime, no cilantro.", "Nut allergy at this table."];

function dietary(id: string): string {
  let hash = 0;
  for (const char of id) hash += char.charCodeAt(0);
  return dietaryChoices[hash % dietaryChoices.length];
}

function documentId(seed: string): string {
  let hash = 2166136261;
  for (let index = 0; index < seed.length; index += 1) hash = Math.imul(hash ^ seed.charCodeAt(index), 16777619);
  const hex = (value: number) => (value >>> 0).toString(16).padStart(8, "0");
  const raw = `${hex(hash)}${hex(Math.imul(hash, 3))}${hex(Math.imul(hash, 5))}${hex(Math.imul(hash, 7))}`.slice(0, 32);
  return `${raw.slice(0, 8)}-${raw.slice(8, 12)}-4${raw.slice(13, 16)}-a${raw.slice(17, 20)}-${raw.slice(20, 32)}`;
}

// Made-up people and places for the demo caterer (1.7). The streets are invented; none is a real client or address.
const demoContacts = ["Marisol Vega", "Daniel Okafor", "Priya Raman", "Tomás Herrera", "Lena Fischer", "Andre Baptiste", "Sofia Castillo", "Kevin Tran"];
const demoVenues = ["Harbor Room", "Palm Court Hall", "Sunset Terrace", "Bayfront Studio", "Orchid Pavilion"];
const demoAddresses: Record<string, string[]> = {
  Westchester: ["4410 Mango Leaf Way, 33155", "8702 Cypress Hollow Ct, 33165", "2219 Sabal Grove Ln, 33174"],
  "The Hammocks": ["15120 Heron Bend Dr, 33196", "14388 Pelican Reach Ave, 33196"],
  Brickell: ["1180 Coral Lantern St, 33131", "930 Tidewater Plaza, 33130", "1555 Bayglass Ave, 33129"],
  "Coconut Grove": ["3301 Banyan Mist Rd, 33133", "2875 Seagrape Row, 33133"],
};

function madeUp(id: string, choices: string[]): string {
  let hash = 0;
  for (const char of id) hash = (hash * 31 + char.charCodeAt(0)) >>> 0;
  return choices[hash % choices.length];
}

type Built = { job: CateringJob; money: CateringJobMoney };

function build(): Built[] {
  return taipaDemo.orders.map((order) => {
    const style = serviceStyle(order.type);
    const status = jobStatus(order.status);
    const name = locationName.get(order.locationId) ?? "Brickell Table Catering";
    const account = style === "drop_off" ? accounts[2] : style === "pickup" ? accounts[1] : accounts[0];
    const zone = style === "drop_off" ? zones.find((row) => row.locationId === order.locationId && row.feeCents === 500) ?? null : null;
    const lead = madeUp(order.id, demoContacts);
    const venue =
      style === "drop_off"
        ? madeUp(order.id, demoAddresses[zone?.name ?? ""] ?? [`${name}, delivery`])
        : style === "pickup"
          ? `Pickup at ${name}`
          : `${madeUp(order.id, demoVenues)}, served by ${name}`;
    const lines: CateringLine[] = order.lines.map((line, index) => ({
      id: `${order.id}-${index + 1}`,
      cateringItemId: line.itemId,
      name: line.name,
      pricingMode: "fixed",
      servings: null,
      quantity: line.quantity,
      unitPriceCents: line.unitPriceCents,
    }));
    const exempt = account.settings.taxExempt;
    const taxCents = exempt ? 0 : order.taxCents;
    const due = order.subtotalCents + taxCents + order.deliveryFeeCents;
    const applied = order.paid ? due : 0;
    const job: CateringJob = {
      id: order.id,
      customerId: account.id,
      contactId: null,
      accountName: account.name,
      contactName: lead,
      channel: "storefront",
      serviceStyle: style,
      guestCount: guests(order.lines),
      venue,
      status,
      revision: 1,
      deliverByAt: dayStamp(order.offset, order.clock),
      version: 1,
      locationId: order.locationId,
      dietaryNotes: dietary(order.id),
      kitchenReadyAt: dayStamp(order.offset, shiftClock(order.clock, -25)),
      driverPickupAt: dayStamp(order.offset, shiftClock(order.clock, -15)),
      serveEndAt: dayStamp(order.offset, shiftClock(order.clock, 45)),
      lines,
      deliveryZoneId: zone?.id ?? null,
      deliveryZoneName: zone?.name ?? null,
      deliveryFeeCents: order.deliveryFeeCents,
    };
    return {
      job,
      money: {
        subtotalCents: order.subtotalCents,
        appliedCents: applied,
        balanceDueCents: due - applied,
        taxExemptApplies: exempt,
        taxNote: taxNote(order.locationId, exempt),
        payments: [
          {
            id: `${order.id}-deposit`,
            amountCents: Math.min(2000, order.subtotalCents),
            purpose: "deposit",
            voidedAt: dayStamp(order.offset, order.clock),
            voidReason: "Recorded on the wrong check.",
          },
          ...(order.paid
            ? [{ id: `${order.id}-pay`, amountCents: due, purpose: "balance", voidedAt: null, voidReason: null }]
            : []),
        ],
        taxCents,
        deliveryFeeCents: order.deliveryFeeCents,
      },
    };
  });
}

const built = build();
const jobs = built.map((row) => row.job);
const moneyById = new Map(built.map((row) => [row.job.id, row.money]));

function missing(detail: string) {
  return { ok: false as const, status: 404, detail };
}

/** The demo caterer's kitchens are in Miami; a day on its boards is a Miami day. */
function onDay(iso: string, date: string) {
  return localDay(iso, DEMO_ZONE) === date;
}

export function sampleLocations() {
  return locations;
}

export function sampleZones(locationId: string): CateringDeliveryZone[] {
  return zones.filter((zone) => zone.locationId === locationId);
}

export function sampleItems(locationId: string) {
  return items.filter((item) => item.locationId === locationId);
}

export function sampleMenu(locationId: string): MenuCard[] {
  return menuCards.filter((item) => item.locationId === locationId);
}

export function sampleCustomers(search?: string): CateringCustomer[] {
  const term = search?.trim().toLowerCase();
  if (!term) return accounts;
  return accounts.filter((row) =>
    [row.name, row.email, row.phone, ...row.contacts.flatMap((c) => [c.name, c.email, c.phone])].some((value) => value?.toLowerCase().includes(term)));
}

export function sampleCustomer(id: string) {
  const found = accounts.find((row) => row.id === id);
  return found ? { ok: true as const, value: found } : missing("That customer is not in Geek-Accounting.");
}

export function sampleJobList(status?: string, channel?: string) {
  return jobs.filter((job) => (!status || job.status === status) && (!channel || job.channel === channel));
}

export function sampleJob(id: string) {
  const job = jobs.find((row) => row.id === id);
  return job ? { ok: true as const, value: job } : missing("That job does not exist.");
}

export function sampleMoney(id: string) {
  const money = moneyById.get(id);
  return money ? { ok: true as const, value: money } : missing("That job does not exist.");
}

function itemByName(locationId: string, name: string): CateringItem | undefined {
  return items.find((item) => item.locationId === locationId && item.name === name);
}

function quoteLines(locationId: string, picks: { name: string; quantity: number }[]): CateringLine[] {
  return picks.flatMap((pick, index) => {
    const item = itemByName(locationId, pick.name);
    if (!item) return [];
    return [{
      id: `${item.id}-q${index + 1}`,
      cateringItemId: item.id,
      name: item.name,
      pricingMode: "fixed" as const,
      servings: null,
      quantity: pick.quantity,
      unitPriceCents: item.unitPriceCents,
    }];
  });
}

const quoteSpecs: { id: string; locationId: string; accountName: string; contactName: string; guestCount: number; venue: string; offset: number; clock: string; picks: { name: string; quantity: number }[] }[] = [
  {
    id: "c1111111-1111-4111-8111-111111111111",
    locationId: westId,
    accountName: "Westchester Dental Group",
    contactName: "Friday lunch",
    guestCount: 18,
    venue: "West Kitchen",
    offset: 4,
    clock: "12:00",
    picks: [
      { name: "Ceviche Clásico - Fish", quantity: 8 },
      { name: "Causa - Chicken", quantity: 6 },
      { name: "Aji de Gallina", quantity: 6 },
      { name: "Cusqueña", quantity: 8 },
    ],
  },
  {
    id: "c2222222-2222-4222-8222-222222222222",
    locationId: westId,
    accountName: "Bird Road Realty",
    contactName: "Sunday family table",
    guestCount: 12,
    venue: "West Kitchen, Westchester",
    offset: 6,
    clock: "17:30",
    picks: [
      { name: "Pollo Saltado", quantity: 4 },
      { name: "Arroz con Mariscos al Cilantro", quantity: 4 },
      { name: "Papa a la Huancaina", quantity: 4 },
    ],
  },
  {
    id: "c3333333-3333-4333-8333-333333333333",
    locationId: downtownId,
    accountName: "Brickell Law Partners",
    contactName: "Saturday dinner",
    guestCount: 24,
    venue: "Downtown Kitchen",
    offset: 5,
    clock: "19:00",
    picks: [
      { name: "Ceviche de Ají Amarillo - Pescado", quantity: 10 },
      { name: "Anticucho", quantity: 8 },
      { name: "Seco de Res", quantity: 8 },
    ],
  },
];

function builtQuote(spec: (typeof quoteSpecs)[number]): CateringQuote {
  const deliverByAt = dayStamp(spec.offset, spec.clock);
  return {
    id: spec.id,
    bookingId: spec.id,
    locationId: spec.locationId,
    fulfillmentId: null,
    accountName: spec.accountName,
    contactName: spec.contactName,
    source: "phone",
    notes: `${spec.guestCount} guests. Prices are the menu prices.`,
    current: {
      id: `${spec.id}-v1`,
      versionNumber: 1,
      guestCount: spec.guestCount,
      serviceStyle: spec.venue.includes("Westchester") ? "drop_off" : "on_site",
      venue: spec.venue,
      dietaryNotes: dietary(spec.id),
      kitchenReadyAt: dayStamp(spec.offset, shiftClock(spec.clock, -25)),
      driverPickupAt: dayStamp(spec.offset, shiftClock(spec.clock, -15)),
      deliverByAt,
      serveEndAt: dayStamp(spec.offset, shiftClock(spec.clock, 90)),
      status: "draft",
      version: 1,
      lines: quoteLines(spec.locationId, spec.picks),
    },
  };
}

const quotes = quoteSpecs.map(builtQuote);

export function sampleQuotes(): CateringQuoteSummary[] {
  return quotes.map((quote) => ({
    id: quote.id,
    accountName: quote.accountName,
    contactName: quote.contactName,
    versionNumber: quote.current.versionNumber,
    guestCount: quote.current.guestCount,
    venue: quote.current.venue,
    deliverByAt: quote.current.deliverByAt,
    version: quote.current.version,
    locationId: quote.locationId,
  }));
}

export function sampleQuote(id: string): { ok: true; value: CateringQuote } | { ok: false; status: number; detail: string } {
  const quote = quotes.find((row) => row.id === id);
  return quote ? { ok: true, value: quote } : missing("That quote does not exist.");
}

export function sampleKitchen(date: string): CateringKitchenStop[] {
  return jobs
    .filter((job) => onDay(job.kitchenReadyAt, date) && ["confirmed", "in_production", "out_for_delivery"].includes(job.status))
    .sort((a, b) => a.kitchenReadyAt.localeCompare(b.kitchenReadyAt))
    .map((job) => ({
      id: job.id,
      venue: job.venue,
      serviceStyle: job.serviceStyle,
      guestCount: job.guestCount,
      status: job.status,
      revision: job.revision,
      version: job.version,
      kitchenReadyAt: job.kitchenReadyAt,
      deliverByAt: job.deliverByAt,
      dietaryNotes: job.dietaryNotes,
      locationId: job.locationId,
      tasks: job.lines.map((line): CateringKitchenTask => ({
        stationName: "Kitchen",
        stationSort: 1,
        name: line.name,
        quantity: line.quantity,
        unit: "each",
        hasRecipe: recipeItemIds.has(line.cateringItemId),
      })),
    }));
}

export function sampleDrive(date: string): CateringDriverStop[] {
  return jobs
    .filter((job) => onDay(job.deliverByAt, date) && job.serviceStyle === "drop_off" && ["confirmed", "in_production", "out_for_delivery"].includes(job.status))
    .sort((a, b) => a.driverPickupAt.localeCompare(b.driverPickupAt))
    .map((job) => ({
      id: job.id,
      venue: job.venue,
      serviceStyle: job.serviceStyle,
      guestCount: job.guestCount,
      status: job.status,
      revision: job.revision,
      version: job.version,
      driverPickupAt: job.driverPickupAt,
      deliverByAt: job.deliverByAt,
      dietaryNotes: job.dietaryNotes,
      locationId: job.locationId,
      lines: job.lines,
      proof: {
        id: documentId(`${job.id}:proof`),
        fulfillmentId: job.id,
        receivedBy: "Front door",
        note: "Left with the host stand.",
        deliveredAt: job.deliverByAt,
        voidedAt: null,
        voidReason: null,
      },
    }));
}

const stationNames = ["Ceviche", "Cold", "Wok", "Grill", "Bar"] as const;

const stationIds: Record<string, Record<(typeof stationNames)[number], string>> = {
  [westId]: {
    Ceviche: "c5111111-1111-4111-8111-111111111101",
    Cold: "c5111111-1111-4111-8111-111111111102",
    Wok: "c5111111-1111-4111-8111-111111111103",
    Grill: "c5111111-1111-4111-8111-111111111104",
    Bar: "c5111111-1111-4111-8111-111111111105",
  },
  [downtownId]: {
    Ceviche: "c6111111-1111-4111-8111-111111111101",
    Cold: "c6111111-1111-4111-8111-111111111102",
    Wok: "c6111111-1111-4111-8111-111111111103",
    Grill: "c6111111-1111-4111-8111-111111111104",
    Bar: "c6111111-1111-4111-8111-111111111105",
  },
};

function stationIdFor(locationId: string, name: (typeof stationNames)[number], index: number): string {
  return stationIds[locationId]?.[name] ?? `c7111111-1111-4111-8111-11111111110${index + 1}`;
}

export function sampleStations(locationId: string): CateringStation[] {
  return stationNames.map((name, index) => ({ id: stationIdFor(locationId, name, index), locationId, name, sortOrder: index + 1 }));
}

const prepRows: { name: string; quantity: number; unit: string }[] = [
  { name: "Main portion", quantity: 6, unit: "oz" },
  { name: "Ají amarillo", quantity: 1, unit: "oz" },
  { name: "Red onion", quantity: 1, unit: "oz" },
  { name: "Cilantro", quantity: 1, unit: "oz" },
  { name: "Lime", quantity: 1, unit: "each" },
  { name: "Canario beans", quantity: 4, unit: "oz" },
];

function stationFor(name: string, category: string): (typeof stationNames)[number] {
  const text = `${category} ${name}`.toLowerCase();
  if (text.includes("ceviche") || text.includes("tigre")) return "Ceviche";
  if (/wine|beer|caf|t[eé]|cocktail|soda|tea|sangria|pilsen|ipa|cusque|estrella|stella/.test(text)) return "Bar";
  if (text.includes("wok") || text.includes("saltado") || text.includes("chaufa")) return "Wok";
  if (text.includes("parrilla") || text.includes("anticucho") || text.includes("churrasco") || text.includes("seco")) return "Grill";
  return "Cold";
}

export function sampleRecipes(locationId: string): CateringRecipe[] {
  return menuCards.filter((card) => card.locationId === locationId).map((card) => {
    const station = stationFor(card.name, card.category);
    const stationId = stationIdFor(locationId, station, stationNames.indexOf(station));
    return {
      id: `${card.id}-recipe`,
      locationId,
      cateringItemId: card.id,
      name: card.name,
      prepItems: prepRows.map((prep, index) => ({
        id: `${card.id}-prep-${index + 1}`,
        stationId,
        stationName: station,
        stationSort: stationNames.indexOf(station) + 1,
        name: prep.name,
        quantityPerUnit: prep.quantity,
        unit: prep.unit,
        sortOrder: index + 1,
      })),
    };
  });
}

const paperKinds = ["proposal", "kitchen", "front_of_house", "driver", "invoice"] as const;
const papers = new Map<string, string>();

function rememberPaper(seed: string, title: string): string {
  const id = documentId(seed);
  papers.set(id, title);
  return id;
}

export function sampleJobDocuments(jobId: string): CateringDocumentInfo[] {
  const job = jobs.find((row) => row.id === jobId);
  if (!job) return [];
  return paperKinds.map((kind, index) => ({
    id: rememberPaper(`${job.id}:${kind}`, `${kind.replaceAll("_", " ")} for ${job.contactName}, ${job.venue}`),
    revision: 1,
    kind,
    voidedAt: index === 0 ? job.deliverByAt : null,
  }));
}

export function sampleProposalDocuments(proposalVersionId: string): CateringDocumentInfo[] {
  const quote = quotes.find((row) => row.current.id === proposalVersionId);
  if (!quote) return [];
  return [{
    id: rememberPaper(`${proposalVersionId}:proposal`, `proposal for ${quote.contactName}, ${quote.current.venue}`),
    revision: quote.current.versionNumber,
    kind: "proposal",
    voidedAt: null,
  }];
}

export function sampleDocument(id: string): { title: string } | null {
  const title = papers.get(id);
  return title ? { title } : null;
}

for (const job of jobs) {
  for (const kind of paperKinds) {
    papers.set(documentId(`${job.id}:${kind}`), `${kind.replaceAll("_", " ")} for ${job.contactName}, ${job.venue}`);
  }
}
for (const quote of quotes) {
  papers.set(documentId(`${quote.current.id}:proposal`), `proposal for ${quote.contactName}, ${quote.current.venue}`);
}

const recipeItemIds = new Set(locations.flatMap((location) => sampleRecipes(location.id).map((recipe) => recipe.cateringItemId)));
