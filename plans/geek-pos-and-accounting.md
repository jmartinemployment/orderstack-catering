# Geek-POS and Geek-Accounting

Geek-POS and Geek-Accounting are independent applications. One deployment of each serves many clients. OrderStack Catering, Geek Receptionist, and later products call them. Neither application is a route or a table in `orderstack-catering` or `geek_catering`.

Catering keeps its own job record: the invoice PDF, the deposit, the void, the terms, the credit limit, and the tax-exempt certificate. That record settles into these two applications. It does not become them.

```mermaid
flowchart LR
  catering[OrderStackCatering]
  receptionist[GeekReceptionist]
  pos[GeekPOS]
  books[GeekAccounting]
  paypal[PayPal]
  stripe[Stripe]
  qbo[QuickBooks]
  xero[Xero]
  catering --> pos
  catering --> books
  receptionist --> pos
  pos --> paypal
  pos --> stripe
  books --> qbo
  books --> xero
```

## Status, 2026-12-06

- Geek-POS is not built. There is no Geek-POS repo. The pieces that exist are `GeekBackend/GeekAPI/Services/Voice/Billing/PayPalRest.cs`, the `PAYPAL_PLAN_*` settings it uses for Geek Receptionist, and the overage charge reference `GR-OVERAGE`. There is no Stripe client in the tree. The "stripe" hits in non-test C# are comments and an unrelated method name.
- Geek-Accounting is the AccountGo application in `/Users/jeffmartin/development/geek-accounting`. The `CateringJob` work was removed from there on 2026-12-06. See `plans/accountgo-catering-job.md`.
- Rule, 2026-12-06: no direct Supabase connections are allowed, for either application. Both are reached over HTTP through their own APIs.
- Resolved 2026-12-06: catering owns the job. AccountGo owns the customer, contact and commercial documents. There is no `CateringJob` in AccountGo. See `plans/application.md`, decision 13.

## Geek-POS

A charge names an amount, a reference, and the client account that receives the money. Every charge request also carries an idempotency key. The key is the charge reference. A repeat of that key returns the original charge.

A checkout the person is waiting on uses one token request and one provider call, as in `GeekBackend/GeekAPI/Services/Voice/Billing/PayPalRest.cs`. A failure of that call returns to the person. A background charge retries with the same idempotency key. `GR-OVERAGE-{id}` and a catering settlement are background charges. A transient failure of those charges is retried. The key keeps the retry from charging the client twice.

Online payment is required. PayPal and Stripe each complete a payment from a link or a checkout, and the paid amount is recorded against that reference. Completion is not confined to the first HTTP response. Payment intents, 3-D Secure, ACH, disputes, and refunds arrive later. A card reader at a till is a later use of the same two connectors.

Geek-POS accepts the provider webhook, checks the signature, and stores the event under the provider's event id. A replay of that event does not settle the charge a second time. When the charge changes, Geek-POS sends the calling application an outbound webhook. A connected screen may receive the same event over SignalR. That notice is how OrderStack Catering moves an invoice from pending to paid, and how Geek Receptionist learns the result of an overage charge.

The outbound webhook retries with exponential backoff. A notice that keeps failing is stored in a dead-letter queue. The retry delivers the notice. The charge is already settled from the provider event, so the retry does not charge the client again. This covers a caller that is mid-deployment when the provider webhook arrives.

Geek Receptionist keeps its tier plans (`PAYPAL_PLAN_STARTER`, `PAYPAL_PLAN_STANDARD`, `PAYPAL_PLAN_PRO`, `PAYPAL_PLAN_PREMIUM`) and its overage rule (`GR-OVERAGE-{id}`). Those rules call Geek-POS. There is no Stripe client in the tree today. Live receptionist billing stays on its current PayPal path until Geek-POS can take the same charge.

ERPNext POS is not this application. A POS Invoice there posts stock and a general ledger inside ERPNext.

## Geek-Accounting

Geek-Accounting is the full AccountGo application in its own repository, licensed AGPL-3.0-only. That application includes the .NET 10 API and the React UI: company onboarding, customer and supplier documents, tax filings, bank reconciliation, and sign-in. Copyleft covers this application and any code compiled or linked into it. OrderStack Catering, Geek Receptionist, and Geek-POS keep their own licenses. They integrate with this application over HTTP and do not link it. The earlier GnuCash basis is replaced by this application.

On 2026-12-04 Jeff corrected the direction. Geek products integrate with AccountGo. AccountGo is not reduced to a Book, Account, Transaction, and Split interface, and its React application stays in the project. "AccountGo", "AccountGo Cloud", and the AccountGo logos remain the upstream project's trademarks.

Callers do not reference this application's projects, domain types, or packages. Geek-Accounting has its own PostgreSQL database.

QuickBooks and Xero stay inside AccountGo's own accounting features. Catering does not call them directly.

The earlier plan to replace AccountGo's ledger with integer minor units, a Book, Account, Transaction, and Split vocabulary, chart roles, and `ledger_sync_outbox` is withdrawn. Use the application's own books and journals.

## Credentials and callers

Geek-POS stores, per client account, the PayPal and Stripe credentials that receive that client's money, including a connected-account or partner id. Geek-Accounting stores, per book, that client's QuickBooks and Xero OAuth tokens. Each application refreshes its own tokens. The secrets stay in that application's secret store.

OrderStack Catering and Geek Receptionist authenticate to both applications with OpenIddict client credentials. A caller may name only a client account it has been granted. A catering charge for another client's account is refused.

## Order

1. Geek-POS is not built yet (no repo as of 2026-12-06). Stripe is the first connector, so webhook verification and the idempotency key are part of the charge interface from the start. PayPal is the second connector on that same interface. The HTTP in `PayPalRest.cs` is adapted to it. Live receptionist billing stays on its current PayPal path until Geek-POS can take the same charge.
2. Geek-Accounting is the full AccountGo application, API and React UI. OrderStack Catering integrates with that application. The application is not reshaped around a narrower ledger vocabulary.
3. After OrderStack Catering is working, catering calls both. Geek Receptionist calls Geek-POS for the charges it already makes.
4. QuickBooks and Xero stay AccountGo's own connectors. Catering does not call them directly.
