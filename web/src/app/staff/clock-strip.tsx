"use client";

import { useEffect, useRef, useState } from "react";
import {
  deriveClocks,
  handSetClocks,
  type ClockName,
  type ClockRules,
  type ClockValues,
} from "@/lib/clock-rules";

const order: { name: keyof ClockValues; label: string }[] = [
  { name: "kitchenReadyAt", label: "Kitchen ready" },
  { name: "driverPickupAt", label: "Driver pickup" },
  { name: "deliverByAt", label: "Deliver by" },
  { name: "serveEndAt", label: "Serve end" },
];

/**
 * The clock strip (1.2): Kitchen ready · Driver pickup · Deliver by · Serve end. Staff type deliver-by and the other three follow
 * the location's rules. Typing in one of the other three sets it by hand: it shows a dot and "set by hand" and stays put when
 * deliver-by, the service style or the delivery zone changes. It reads the style and zone from the form it sits in.
 */
export function ClockStrip({
  rules,
  initial,
  initialStyle,
  initialZoneId,
  foldable = false,
}: {
  rules: ClockRules;
  initial: ClockValues;
  initialStyle: string;
  initialZoneId: string | null;
  /** The phone order (Sprint 2.6): staff type only deliver-by; the other three fold away until opened. */
  foldable?: boolean;
}) {
  const [unfolded, setUnfolded] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const [context, setContext] = useState({ serviceStyle: initialStyle, deliveryZoneId: initialZoneId });
  const [handSet, setHandSet] = useState<Set<ClockName>>(
    () => new Set(initial.deliverByAt ? handSetClocks(initial, { rules, ...context }) : []),
  );
  const [values, setValues] = useState<ClockValues>(() =>
    initial.deliverByAt ? deriveClocks(initial, handSet, { rules, ...context }) : initial,
  );

  // Follow the service style and delivery zone chosen elsewhere in the same form, and re-derive when either changes.
  useEffect(() => {
    const form = box.current?.closest("form");
    if (!form) return;
    const read = (event: Event) => {
      const target = event.target as HTMLElement | null;
      if (!target || !("name" in target) || !["serviceStyle", "deliveryZoneId"].includes(String(target.name))) return;
      const style = (form.elements.namedItem("serviceStyle") as HTMLSelectElement | null)?.value ?? initialStyle;
      const zone = (form.elements.namedItem("deliveryZoneId") as HTMLSelectElement | null)?.value || initialZoneId;
      const next = { serviceStyle: style, deliveryZoneId: zone ?? null };
      setContext(next);
      setValues((current) =>
        current.deliverByAt ? deriveClocks(current, handSet, { rules, ...next }) : current,
      );
    };
    form.addEventListener("change", read);
    return () => form.removeEventListener("change", read);
  }, [handSet, rules, initialStyle, initialZoneId]);

  const change = (name: keyof ClockValues, value: string) => {
    if (name === "deliverByAt") {
      setValues((current) => deriveClocks({ ...current, deliverByAt: value }, handSet, { rules, ...context }));
      return;
    }
    const next = new Set(handSet).add(name);
    setHandSet(next);
    setValues((current) => deriveClocks({ ...current, [name]: value }, next, { rules, ...context }));
  };

  // A clock the rules could not derive (a rule not set yet) is never hidden: it has to be typed.
  const missing = !!values.deliverByAt && order.some(({ name }) => !values[name]);
  const open = !foldable || unfolded || missing;
  const time = (value: string) => (value ? value.slice(11, 16) : "not set");

  return (
    <div ref={box} className="grid gap-3 sm:grid-cols-4" role="group" aria-label="Clocks">
      {foldable ? (
        <button
          type="button"
          aria-expanded={open}
          onClick={() => setUnfolded(!unfolded)}
          className="text-left text-sm sm:col-span-4"
        >
          Clocks {open ? "▾" : "▸"} Kitchen ready {time(values.kitchenReadyAt)} · Driver pickup {time(values.driverPickupAt)} · Serve end {time(values.serveEndAt)}
        </button>
      ) : null}
      {order.map(({ name, label }) => {
        const byHand = name !== "deliverByAt" && handSet.has(name as ClockName);
        const hidden = !open && name !== "deliverByAt";
        return (
          <label key={name} className={`grid gap-1 text-sm ${hidden ? "hidden" : ""}`}>
            <span className="flex items-center gap-2">
              {label}
              {byHand ? (
                <span className="flex items-center gap-1 text-xs text-[#8C2703]">
                  <span aria-hidden className="inline-block h-2 w-2 rounded-full bg-[#C83803]" />
                  set by hand
                </span>
              ) : null}
            </span>
            <input
              name={name}
              type="datetime-local"
              required={!hidden}
              value={values[name]}
              onChange={(event) => change(name, event.target.value)}
              className="h-10 rounded border border-black/10 px-2 dark:border-white/15"
            />
          </label>
        );
      })}
    </div>
  );
}
