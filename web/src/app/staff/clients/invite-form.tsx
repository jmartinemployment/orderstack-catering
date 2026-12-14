"use client";

import { useState } from "react";
import { inviteAction } from "@/app/staff/clients/actions";

export interface InviteAccount {
  id: string;
  name: string;
  contacts: { id: string; name: string; email: string | null }[];
}

const field = "h-10 rounded border border-black/15 px-2";

/** Invite one of an account's contacts (or anyone, for that account) to sign in as the account. Choosing a contact fills their name and email. */
export function InviteForm({ accounts }: { accounts: InviteAccount[] }) {
  const [customerId, setCustomerId] = useState("");
  const [contactId, setContactId] = useState("");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const account = accounts.find((a) => a.id === customerId) ?? null;

  return (
    <form action={inviteAction} className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4 lg:items-end">
      <label className="grid gap-1 text-sm">
        Account
        <select name="customerId" required value={customerId} className={field}
          onChange={(e) => { setCustomerId(e.target.value); setContactId(""); }}>
          <option value="">Choose…</option>
          {accounts.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
        </select>
      </label>
      <label className="grid gap-1 text-sm">
        Contact
        <select name="contactId" value={contactId} className={field} disabled={!account || account.contacts.length === 0}
          onChange={(e) => {
            setContactId(e.target.value);
            const contact = account?.contacts.find((c) => c.id === e.target.value);
            if (contact) { setName(contact.name); setEmail(contact.email ?? ""); }
          }}>
          <option value="">{account && account.contacts.length > 0 ? "Someone else" : "No contacts"}</option>
          {account?.contacts.map((c) => <option key={c.id} value={c.id}>{c.name}{c.email ? ` · ${c.email}` : ""}</option>)}
        </select>
      </label>
      <label className="grid gap-1 text-sm">Name<input name="name" required maxLength={120} value={name} onChange={(e) => setName(e.target.value)} className={field} /></label>
      <label className="grid gap-1 text-sm">Email<input name="email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} className={field} /></label>
      <button type="submit" className="btn btn-primary w-fit">Send invitation</button>
    </form>
  );
}
