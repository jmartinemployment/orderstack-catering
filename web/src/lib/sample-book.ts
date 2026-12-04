import type { CateringDeliveryZone, CateringItem, CateringLocation } from "@/lib/catering-api";
import type { CateringJob, CateringLine, CateringQuote, CateringQuoteSummary } from "@/lib/catering-jobs";
import type { CateringAccount, CateringJobMoney, CateringPayment } from "@/lib/catering-ledger";
import type { CateringDriverStop, CateringKitchenStop, CateringKitchenTask, CateringRecipe, CateringStation } from "@/lib/catering-production";

const LOCATION = "a1000000-0000-4000-8000-000000000001";
const TAX_PPM = 82500;

const DOWNTOWN = "a2000000-0000-4000-8000-000000000001";
const WEST = "a2000000-0000-4000-8000-000000000002";

const LUNCH = "a3000000-0000-4000-8000-000000000001";
const BUFFET = "a3000000-0000-4000-8000-000000000002";
const BREAKFAST = "a3000000-0000-4000-8000-000000000003";
const COFFEE = "a3000000-0000-4000-8000-000000000004";
const CAKE = "a3000000-0000-4000-8000-000000000005";
const FRUIT = "a3000000-0000-4000-8000-000000000006";

const HARBOR = "a4000000-0000-4000-8000-000000000001";
const CLINIC = "a4000000-0000-4000-8000-000000000002";
const SCHOOL = "a4000000-0000-4000-8000-000000000003";

const location: CateringLocation = {
  id: LOCATION,
  name: "Main kitchen",
  taxRatePpm: TAX_PPM,
  dailyGuestCap: 120,
  version: 1,
};

const zones: CateringDeliveryZone[] = [
  { id: DOWNTOWN, locationId: LOCATION, name: "Downtown", minimumSubtotalCents: 15000, feeCents: 2500 },
  { id: WEST, locationId: LOCATION, name: "West side", minimumSubtotalCents: 25000, feeCents: 4500 },
];

const items: CateringItem[] = [
  { id: LUNCH, locationId: LOCATION, name: "Boxed lunch", pricingMode: "per_person", servings: 1, leadTimeMinutes: 240, minQty: 1, maxQty: null, unitPriceCents: 1800, version: 1 },
  { id: BUFFET, locationId: LOCATION, name: "Hot lunch buffet", pricingMode: "per_person", servings: 1, leadTimeMinutes: 1440, minQty: 1, maxQty: null, unitPriceCents: 2400, version: 1 },
  { id: BREAKFAST, locationId: LOCATION, name: "Breakfast box", pricingMode: "per_person", servings: 1, leadTimeMinutes: 240, minQty: 1, maxQty: null, unitPriceCents: 1400, version: 1 },
  { id: COFFEE, locationId: LOCATION, name: "Coffee service", pricingMode: "fixed", servings: null, leadTimeMinutes: 120, minQty: 1, maxQty: null, unitPriceCents: 7500, version: 1 },
  { id: CAKE, locationId: LOCATION, name: "Sheet cake", pricingMode: "fixed", servings: null, leadTimeMinutes: 1440, minQty: 1, maxQty: 4, unitPriceCents: 4500, version: 1 },
  { id: FRUIT, locationId: LOCATION, name: "Fruit tray", pricingMode: "per_person", servings: 8, leadTimeMinutes: 240, minQty: 1, maxQty: null, unitPriceCents: 900, version: 1 },
];

const accounts: CateringAccount[] = [
  { id: HARBOR, locationId: LOCATION, name: "Harborview Law", billingEmail: "office@harborview.example", terms: "Net 15. A deposit is due when the job is confirmed.", creditLimitCents: 750000, taxExempt: false, taxCertificate: null, taxCertificateExpiresOn: null },
  { id: CLINIC, locationId: LOCATION, name: "Riverside Clinic", billingEmail: "events@riverside.example", terms: "Due on delivery.", creditLimitCents: null, taxExempt: false, taxCertificate: null, taxCertificateExpiresOn: null },
  { id: SCHOOL, locationId: LOCATION, name: "Lincoln Elementary", billingEmail: "ap@lincoln.example", terms: "Net 30. Quote the school, not the teacher.", creditLimitCents: 200000, taxExempt: true, taxCertificate: "EX-4412", taxCertificateExpiresOn: "2027-06-30" },
];

const catalog = new Map(items.map((item) => [item.id, item]));
const accountById = new Map(accounts.map((account) => [account.id, account]));
const zoneById = new Map(zones.map((zone) => [zone.id, zone]));

function day(offset: number): string {
  const now = new Date();
  return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + offset)).toISOString().slice(0, 10);
}

function at(offset: number, clock: string): string {
  return `${day(offset)}T${clock}:00.000Z`;
}

function linesFor(jobId: string, guestCount: number, picks: { itemId: string; quantity?: number }[]): CateringLine[] {
  return picks.map((pick, index) => {
    const item = catalog.get(pick.itemId)!;
    const quantity = item.pricingMode === "per_person" ? Math.ceil(guestCount / (item.servings ?? 1)) : pick.quantity ?? 1;
    return {
      id: `${jobId}-line-${index + 1}`,
      cateringItemId: item.id,
      name: item.name,
      pricingMode: item.pricingMode,
      servings: item.servings,
      quantity,
      unitPriceCents: item.unitPriceCents,
    };
  });
}

function taxFor(accountId: string, subtotal: number): { tax: number; note: string; applies: boolean } {
  const account = accountById.get(accountId)!;
  const today = day(0);
  const applies = account.taxExempt && (account.taxCertificateExpiresOn === null || account.taxCertificateExpiresOn >= today);
  if (applies) return { tax: 0, note: "Tax-exempt certificate on the account.", applies: true };
  const tax = Math.floor((subtotal * TAX_PPM + 500_000) / 1_000_000);
  return { tax, note: "Location tax 8.25%.", applies: false };
}

type Pay = { purpose: "deposit" | "balance"; amountCents: number; voided?: string };

type JobSpec = {
  id: string;
  accountId: string;
  contactName: string;
  channel: string;
  serviceStyle: string;
  guestCount: number;
  venue: string;
  status: string;
  offset: number;
  kitchen: string;
  driver: string;
  deliver: string;
  serve: string;
  dietaryNotes: string | null;
  zoneId: string | null;
  picks: { itemId: string; quantity?: number }[];
  payments: Pay[];
  paidInFull?: boolean;
};

const specs: JobSpec[] = [
  {
    id: "a5000000-0000-4000-8000-000000000001",
    accountId: HARBOR,
    contactName: "Maya Chen",
    channel: "phone",
    serviceStyle: "drop_off",
    guestCount: 36,
    venue: "Harborview Law, 4th floor",
    status: "confirmed",
    offset: 0,
    kitchen: "09:00",
    driver: "10:40",
    deliver: "11:30",
    serve: "13:00",
    dietaryNotes: "Two vegetarian. One gluten-free.",
    zoneId: DOWNTOWN,
    picks: [{ itemId: LUNCH }, { itemId: COFFEE, quantity: 2 }],
    payments: [
      { purpose: "deposit", amountCents: 5000, voided: "Card declined. Replaced the same morning." },
      { purpose: "deposit", amountCents: 40000 },
    ],
  },
  {
    id: "a5000000-0000-4000-8000-000000000002",
    accountId: CLINIC,
    contactName: "Andre Walsh",
    channel: "phone",
    serviceStyle: "buffet",
    guestCount: 84,
    venue: "Riverside Clinic, staff lounge",
    status: "in_production",
    offset: 0,
    kitchen: "08:00",
    driver: "11:00",
    deliver: "12:15",
    serve: "14:00",
    dietaryNotes: "No shellfish.",
    zoneId: WEST,
    picks: [{ itemId: BUFFET }, { itemId: CAKE, quantity: 2 }],
    payments: [{ purpose: "deposit", amountCents: 100000 }],
  },
  {
    id: "a5000000-0000-4000-8000-000000000003",
    accountId: SCHOOL,
    contactName: "Priya Shah",
    channel: "storefront",
    serviceStyle: "drop_off",
    guestCount: 28,
    venue: "Lincoln Elementary, cafeteria",
    status: "out_for_delivery",
    offset: 0,
    kitchen: "13:00",
    driver: "14:10",
    deliver: "15:00",
    serve: "16:00",
    dietaryNotes: "Nut-free building.",
    zoneId: DOWNTOWN,
    picks: [{ itemId: BREAKFAST }, { itemId: FRUIT }],
    payments: [],
    paidInFull: true,
  },
  {
    id: "a5000000-0000-4000-8000-000000000004",
    accountId: HARBOR,
    contactName: "Maya Chen",
    channel: "phone",
    serviceStyle: "pickup",
    guestCount: 18,
    venue: "Harborview Law, reception",
    status: "confirmed",
    offset: -1,
    kitchen: "10:00",
    driver: "11:00",
    deliver: "12:00",
    serve: "12:30",
    dietaryNotes: null,
    zoneId: null,
    picks: [{ itemId: LUNCH }],
    payments: [],
  },
  {
    id: "a5000000-0000-4000-8000-000000000005",
    accountId: CLINIC,
    contactName: "Andre Walsh",
    channel: "proposal",
    serviceStyle: "drop_off",
    guestCount: 42,
    venue: "Riverside Clinic, board room",
    status: "confirmed",
    offset: -4,
    kitchen: "09:30",
    driver: "11:00",
    deliver: "11:45",
    serve: "13:30",
    dietaryNotes: null,
    zoneId: WEST,
    picks: [{ itemId: BUFFET }, { itemId: COFFEE, quantity: 1 }],
    payments: [{ purpose: "deposit", amountCents: 50000 }],
  },
  {
    id: "a5000000-0000-4000-8000-000000000006",
    accountId: HARBOR,
    contactName: "Maya Chen",
    channel: "storefront",
    serviceStyle: "drop_off",
    guestCount: 20,
    venue: "Harborview Law, lobby walkthrough",
    status: "cancelled",
    offset: -5,
    kitchen: "08:30",
    driver: "10:00",
    deliver: "10:30",
    serve: "11:30",
    dietaryNotes: null,
    zoneId: DOWNTOWN,
    picks: [{ itemId: LUNCH }],
    payments: [],
  },
  {
    id: "a5000000-0000-4000-8000-000000000007",
    accountId: SCHOOL,
    contactName: "Priya Shah",
    channel: "phone",
    serviceStyle: "drop_off",
    guestCount: 64,
    venue: "Lincoln Elementary, gym",
    status: "confirmed",
    offset: 1,
    kitchen: "09:00",
    driver: "10:30",
    deliver: "11:30",
    serve: "13:30",
    dietaryNotes: "Nut-free building.",
    zoneId: DOWNTOWN,
    picks: [{ itemId: BUFFET }, { itemId: FRUIT }],
    payments: [],
  },
  {
    id: "a5000000-0000-4000-8000-000000000008",
    accountId: HARBOR,
    contactName: "Maya Chen",
    channel: "phone",
    serviceStyle: "drop_off",
    guestCount: 22,
    venue: "Harborview Law, client lunch",
    status: "draft",
    offset: 2,
    kitchen: "10:00",
    driver: "11:20",
    deliver: "12:00",
    serve: "13:30",
    dietaryNotes: null,
    zoneId: DOWNTOWN,
    picks: [{ itemId: LUNCH }, { itemId: COFFEE, quantity: 1 }],
    payments: [],
  },
  {
    id: "a5000000-0000-4000-8000-000000000009",
    accountId: CLINIC,
    contactName: "Andre Walsh",
    channel: "storefront",
    serviceStyle: "pickup",
    guestCount: 16,
    venue: "Riverside Clinic, pickup window",
    status: "confirmed",
    offset: 6,
    kitchen: "07:30",
    driver: "08:00",
    deliver: "08:30",
    serve: "09:30",
    dietaryNotes: null,
    zoneId: null,
    picks: [{ itemId: BREAKFAST }, { itemId: CAKE, quantity: 1 }],
    payments: [{ purpose: "deposit", amountCents: 10000 }],
  },
  {
    id: "a5000000-0000-4000-8000-00000000000a",
    accountId: SCHOOL,
    contactName: "Priya Shah",
    channel: "storefront",
    serviceStyle: "buffet",
    guestCount: 110,
    venue: "Lincoln Elementary, field day",
    status: "draft",
    offset: 9,
    kitchen: "08:00",
    driver: "09:30",
    deliver: "10:30",
    serve: "14:00",
    dietaryNotes: "Nut-free building. Extra fruit.",
    zoneId: DOWNTOWN,
    picks: [{ itemId: BREAKFAST }, { itemId: FRUIT }, { itemId: CAKE, quantity: 3 }],
    payments: [],
  },
  {
    id: "a5000000-0000-4000-8000-00000000000b",
    accountId: HARBOR,
    contactName: "Maya Chen",
    channel: "phone",
    serviceStyle: "buffet",
    guestCount: 48,
    venue: "Harborview Law, all-hands",
    status: "confirmed",
    offset: 12,
    kitchen: "09:00",
    driver: "10:45",
    deliver: "11:30",
    serve: "14:00",
    dietaryNotes: "Two vegetarian.",
    zoneId: DOWNTOWN,
    picks: [{ itemId: BUFFET }, { itemId: COFFEE, quantity: 2 }],
    payments: [{ purpose: "deposit", amountCents: 60000 }],
  },
];

function build(spec: JobSpec): { job: CateringJob; money: CateringJobMoney } {
  const account = accountById.get(spec.accountId)!;
  const zone = spec.zoneId ? zoneById.get(spec.zoneId)! : null;
  const lines = linesFor(spec.id, spec.guestCount, spec.picks);
  const subtotal = lines.reduce((sum, line) => sum + line.quantity * line.unitPriceCents, 0);
  const tax = taxFor(spec.accountId, subtotal);
  const fee = zone?.feeCents ?? 0;
  const due = subtotal + tax.tax + fee;
  const payments: CateringPayment[] = spec.payments.map((payment, index) => ({
    id: `${spec.id}-pay-${index + 1}`,
    amountCents: payment.amountCents,
    purpose: payment.purpose,
    voidedAt: payment.voided ? at(spec.offset, "08:00") : null,
    voidReason: payment.voided ?? null,
  }));
  if (spec.paidInFull) {
    payments.push({
      id: `${spec.id}-pay-full`,
      amountCents: due,
      purpose: "balance",
      voidedAt: null,
      voidReason: null,
    });
  }
  const applied = payments.reduce((sum, payment) => sum + (payment.voidedAt ? 0 : payment.amountCents), 0);
  const job: CateringJob = {
    id: spec.id,
    accountId: account.id,
    accountName: account.name,
    contactName: spec.contactName,
    channel: spec.channel,
    serviceStyle: spec.serviceStyle,
    guestCount: spec.guestCount,
    venue: spec.venue,
    status: spec.status,
    revision: 1,
    deliverByAt: at(spec.offset, spec.deliver),
    version: 1,
    locationId: LOCATION,
    dietaryNotes: spec.dietaryNotes,
    kitchenReadyAt: at(spec.offset, spec.kitchen),
    driverPickupAt: at(spec.offset, spec.driver),
    serveEndAt: at(spec.offset, spec.serve),
    lines,
    deliveryZoneId: zone?.id ?? null,
    deliveryZoneName: zone?.name ?? null,
    deliveryFeeCents: fee,
  };
  return {
    job,
    money: {
      subtotalCents: subtotal,
      appliedCents: applied,
      balanceDueCents: due - applied,
      taxExemptApplies: tax.applies,
      taxNote: tax.note,
      payments,
      taxCents: tax.tax,
      deliveryFeeCents: fee,
    },
  };
}

const built = specs.map(build);
const jobs = built.map((row) => row.job);
const moneyById = new Map(built.map((row) => [row.job.id, row.money]));

type QuoteSpec = {
  id: string;
  accountId: string;
  contactName: string;
  source: string;
  notes: string;
  serviceStyle: string;
  guestCount: number;
  venue: string;
  offset: number;
  kitchen: string;
  driver: string;
  deliver: string;
  serve: string;
  dietaryNotes: string | null;
  picks: { itemId: string; quantity?: number }[];
};

const quoteSpecs: QuoteSpec[] = [
  {
    id: "a6000000-0000-4000-8000-000000000001",
    accountId: HARBOR,
    contactName: "Elena Westbrook",
    source: "phone",
    notes: "Tasting for a Saturday wedding. She has not chosen the cake.",
    serviceStyle: "plated",
    guestCount: 30,
    venue: "The Boathouse",
    offset: 3,
    kitchen: "15:00",
    driver: "16:30",
    deliver: "17:00",
    serve: "20:00",
    dietaryNotes: "One vegan at the tasting.",
    picks: [{ itemId: BUFFET }, { itemId: CAKE, quantity: 1 }],
  },
  {
    id: "a6000000-0000-4000-8000-000000000002",
    accountId: CLINIC,
    contactName: "Andre Walsh",
    source: "email",
    notes: "Holiday party. Headcount is still a guess.",
    serviceStyle: "buffet",
    guestCount: 140,
    venue: "Riverside Clinic, atrium",
    offset: 16,
    kitchen: "14:00",
    driver: "16:00",
    deliver: "17:00",
    serve: "21:00",
    dietaryNotes: "No shellfish.",
    picks: [{ itemId: BUFFET }, { itemId: COFFEE, quantity: 4 }, { itemId: CAKE, quantity: 4 }],
  },
  {
    id: "a6000000-0000-4000-8000-000000000003",
    accountId: CLINIC,
    contactName: "Dr. Patel",
    source: "storefront",
    notes: "Office breakfast. Waiting on the room.",
    serviceStyle: "drop_off",
    guestCount: 12,
    venue: "Patel Family Practice",
    offset: 4,
    kitchen: "06:30",
    driver: "07:20",
    deliver: "07:45",
    serve: "09:00",
    dietaryNotes: null,
    picks: [{ itemId: BREAKFAST }, { itemId: COFFEE, quantity: 1 }],
  },
];

const quotes: CateringQuote[] = quoteSpecs.map((spec) => {
  const account = accountById.get(spec.accountId)!;
  return {
    id: spec.id,
    bookingId: spec.id.replace("a600", "a620"),
    locationId: LOCATION,
    fulfillmentId: null,
    accountName: account.name,
    contactName: spec.contactName,
    source: spec.source,
    notes: spec.notes,
    current: {
      id: spec.id.replace("a600", "a610"),
      versionNumber: 1,
      guestCount: spec.guestCount,
      serviceStyle: spec.serviceStyle,
      venue: spec.venue,
      dietaryNotes: spec.dietaryNotes,
      kitchenReadyAt: at(spec.offset, spec.kitchen),
      driverPickupAt: at(spec.offset, spec.driver),
      deliverByAt: at(spec.offset, spec.deliver),
      serveEndAt: at(spec.offset, spec.serve),
      status: "draft",
      version: 1,
      lines: linesFor(spec.id, spec.guestCount, spec.picks),
    },
  };
});

function missing(detail: string) {
  return { ok: false as const, status: 404, detail };
}

export function sampleLocations() {
  return [location];
}

export function sampleZones(locationId: string) {
  return locationId === LOCATION ? zones : [];
}

export function sampleItems(locationId: string) {
  return locationId === LOCATION ? items : [];
}

export function sampleAccounts() {
  return accounts;
}

export function sampleAccount(id: string) {
  const account = accountById.get(id);
  return account ? { ok: true as const, value: account } : missing("That account does not exist.");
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
  }));
}

export function sampleQuote(id: string) {
  const quote = quotes.find((row) => row.id === id);
  return quote ? { ok: true as const, value: quote } : missing("That quote does not exist.");
}

function station(name: string): { stationName: string; stationSort: number } {
  if (name === "Hot lunch buffet") return { stationName: "Hot line", stationSort: 1 };
  if (name === "Coffee service") return { stationName: "Beverage", stationSort: 3 };
  if (name === "Sheet cake") return { stationName: "Pastry", stationSort: 4 };
  return { stationName: "Cold", stationSort: 2 };
}

function onDay(iso: string, date: string) {
  return iso.slice(0, 10) === date;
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
      tasks: job.lines.map((line): CateringKitchenTask => {
        const place = station(line.name);
        return {
          stationName: place.stationName,
          stationSort: place.stationSort,
          name: line.name,
          quantity: line.quantity,
          unit: "each",
          hasRecipe: line.name !== "Coffee service",
        };
      }),
    }));
}

export function sampleDrive(date: string): CateringDriverStop[] {
  return jobs
    .filter((job) => onDay(job.deliverByAt, date) && job.serviceStyle !== "pickup" && ["confirmed", "in_production", "out_for_delivery"].includes(job.status))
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
      lines: job.lines,
      proof: null,
    }));
}

const cold: CateringStation = { id: "a8000000-0000-4000-8000-000000000001", locationId: LOCATION, name: "Cold", sortOrder: 2 };
const hot: CateringStation = { id: "a8000000-0000-4000-8000-000000000002", locationId: LOCATION, name: "Hot line", sortOrder: 1 };

export function sampleStations(locationId: string) {
  return locationId === LOCATION ? [hot, cold] : [];
}

export function sampleRecipes(locationId: string): CateringRecipe[] {
  if (locationId !== LOCATION) return [];
  return [
    {
      id: "a8100000-0000-4000-8000-000000000001",
      locationId: LOCATION,
      cateringItemId: LUNCH,
      name: "Boxed lunch",
      prepItems: [
        { id: "a8200000-0000-4000-8000-000000000001", stationId: cold.id, stationName: cold.name, stationSort: cold.sortOrder, name: "Sandwich", quantityPerUnit: 1, unit: "each", sortOrder: 1 },
        { id: "a8200000-0000-4000-8000-000000000002", stationId: cold.id, stationName: cold.name, stationSort: cold.sortOrder, name: "Side salad", quantityPerUnit: 1, unit: "each", sortOrder: 2 },
      ],
    },
  ];
}
