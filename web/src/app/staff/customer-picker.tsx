"use client";

import { useMemo, useState } from "react";
import type { CateringCustomer } from "@/lib/catering-ledger";

/**
 * Who the job or quote is for (P2.3): a customer from the business's Geek-Accounting workspace and one of its contacts, or a new one
 * typed into the fields below it. Posts customerId and contactId; both empty means "new".
 */
export function CustomerPicker({ customers, defaultCustomerId }: { customers: CateringCustomer[]; defaultCustomerId?: string | null }) {
  const [filter, setFilter] = useState("");
  const [customerId, setCustomerId] = useState(defaultCustomerId ?? "");
  const shown = useMemo(() => {
    const term = filter.trim().toLowerCase();
    if (!term) return customers;
    return customers.filter((customer) =>
      [customer.name, customer.email, customer.phone, ...customer.contacts.flatMap((c) => [c.name, c.email, c.phone])]
        .some((value) => value?.toLowerCase().includes(term)) || customer.id === customerId);
  }, [customers, filter, customerId]);
  const chosen = customers.find((customer) => customer.id === customerId) ?? null;
  const primary = chosen?.contacts.find((contact) => contact.isPrimary) ?? chosen?.contacts[0] ?? null;

  return (
    <fieldset className="grid gap-3 rounded border border-black/10 p-3 dark:border-white/15">
      <legend className="px-1 text-sm font-semibold">Customer</legend>
      <label className="grid gap-1 text-sm">
        Find
        <input
          value={filter}
          onChange={(event) => setFilter(event.target.value)}
          placeholder="Name, email or phone"
          className="h-10 rounded border border-black/10 px-2 dark:border-white/15"
        />
      </label>
      <label className="grid gap-1 text-sm">
        Customer
        <select
          name="customerId"
          value={customerId}
          onChange={(event) => setCustomerId(event.target.value)}
          className="h-10 rounded border border-black/10 px-2 dark:border-white/15"
        >
          <option value="">New customer (enter below)</option>
          {shown.map((customer) => (
            <option key={customer.id} value={customer.id}>
              {customer.name}
              {customer.settings.taxExempt ? " (tax-exempt)" : ""}
            </option>
          ))}
        </select>
      </label>
      {chosen ? (
        <label className="grid gap-1 text-sm">
          Contact
          <select name="contactId" defaultValue={primary?.id ?? ""} key={chosen.id} className="h-10 rounded border border-black/10 px-2 dark:border-white/15">
            {chosen.contacts.map((contact) => (
              <option key={contact.id} value={contact.id}>
                {contact.name}
                {contact.phone ? `, ${contact.phone}` : ""}
                {contact.isPrimary ? " (primary)" : ""}
              </option>
            ))}
            <option value="">New contact (enter below)</option>
          </select>
        </label>
      ) : null}
      {chosen?.settings.defaultDeliveryNotes ? <p className="text-sm">Delivery notes: {chosen.settings.defaultDeliveryNotes}</p> : null}
      <p className="text-sm">
        {chosen
          ? "To add a contact to this customer, choose “New contact” and enter the name below."
          : "A new customer is created in Geek-Accounting from the name, email and phone below."}
      </p>
    </fieldset>
  );
}
