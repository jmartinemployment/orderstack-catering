import { guestOrder, publicBusiness } from "@/lib/catering-public";

/** "20261218T163000Z" */
const stamp = (iso: string) => new Date(iso).toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");

/** Text safe inside an iCalendar value: backslash, comma, semicolon and line breaks escaped. */
const text = (value: string) => value.replace(/\\/g, "\\\\").replace(/[,;]/g, (c) => `\\${c}`).replace(/\r?\n/g, "\\n");

/** Add to calendar (Sprint 5.6): the order as one event, in UTC so every calendar shows the guest's own local time. */
export async function GET(_request: Request, { params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const [business, order] = await Promise.all([publicBusiness(), guestOrder(token)]);
  if (!business.ok || !order.ok) return new Response("That order does not exist.", { status: 404 });
  const o = order.value;
  const name = business.value.brand.displayName;
  const start = o.deliverByAt;
  const end = new Date(Date.parse(start) + 60 * 60 * 1000).toISOString();
  const body = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    `PRODID:-//${text(name)}//Order//EN`,
    "BEGIN:VEVENT",
    `UID:${o.number}-${token.slice(0, 8)}@order`,
    `DTSTAMP:${stamp(new Date().toISOString())}`,
    `DTSTART:${stamp(start)}`,
    `DTEND:${stamp(end)}`,
    `SUMMARY:${text(`${name} ${o.delivery ? "delivery" : "pickup"} · order ${o.number}`)}`,
    `LOCATION:${text(o.venue)}`,
    `DESCRIPTION:${text(`${o.guestCount} guests. ${o.nextStep}`)}`,
    "END:VEVENT",
    "END:VCALENDAR",
    "",
  ].join("\r\n");
  return new Response(body, {
    headers: { "Content-Type": "text/calendar; charset=utf-8", "Content-Disposition": `attachment; filename="order-${o.number}.ics"` },
  });
}
