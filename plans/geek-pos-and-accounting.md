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

## Geek-POS

A charge names an amount, a reference, and the client account that receives the money. Every charge request also carries an idempotency key. The key is the charge reference. A repeat of that key returns the original charge.

A checkout the person is waiting on uses one token request and one provider call, as in `GeekBackend/GeekAPI/Services/Voice/Billing/PayPalRest.cs`. A failure of that call returns to the person. A background charge retries with the same idempotency key. `GR-OVERAGE-{id}` and a catering settlement are background charges. A transient failure of those charges is retried. The key keeps the retry from charging the client twice.

Online payment is required. PayPal and Stripe each complete a payment from a link or a checkout, and the paid amount is recorded against that reference. Completion is not confined to the first HTTP response. Payment intents, 3-D Secure, ACH, disputes, and refunds arrive later. A card reader at a till is a later use of the same two connectors.

Geek-POS accepts the provider webhook, checks the signature, and stores the event under the provider's event id. A replay of that event does not settle the charge a second time. When the charge changes, Geek-POS sends the calling application an outbound webhook. A connected screen may receive the same event over SignalR. That notice is how OrderStack Catering moves an invoice from pending to paid, and how Geek Receptionist learns the result of an overage charge.

Geek Receptionist keeps its tier plans (`PAYPAL_PLAN_STARTER`, `PAYPAL_PLAN_STANDARD`, `PAYPAL_PLAN_PRO`, `PAYPAL_PLAN_PREMIUM`) and its overage rule (`GR-OVERAGE-{id}`). Those rules call Geek-POS. There is no Stripe client in the tree today. Live receptionist billing stays on its current PayPal path until Geek-POS can take the same charge.

ERPNext POS is not this application. A POS Invoice there posts stock and a general ledger inside ERPNext.

## Geek-Accounting

GnuCash is the basis. The interface is a Book, an Account, a Transaction, and a Split. One book is one client. A transaction's splits balance or the post fails. The application keeps its own database. One deployment holds many books.

`libgnucash` is GPL-2.0-or-later. It is not linked into GeekAPI, and the C engine is not copied into GeekBackend.

Akaunting, Frappe Books, LedgerSMB, and ERPNext's ledger are not this application.

QuickBooks and Xero are connectors on this interface, added after OrderStack Catering is working. Catering does not call them. An entry already in the book is what those connectors send on.

### Books, money, and posting

Amounts are integers in minor units, stored as `BIGINT`, with an ISO 4217 currency code on the book.

A split names the same `book_id` as its account and its transaction. Accounts and transactions are unique on `(book_id, id)`. The database rejects a split that crosses books. The zero-sum check runs inside the posting transaction. Before running balances are written, the post locks the affected accounts with `SELECT … FOR UPDATE`, or serializes writes for that `book_id`.

A posted transaction stays as posted. A catering void and a Geek-POS refund each post a reversing transaction. The reversal flips the original debits and credits and stores the original transaction id.

Creating a book inserts the standard chart of accounts. Each account in that chart has a system role. Callers post to a role, and Geek-Accounting resolves the role to the account in that book. The first roles are `ACCOUNTS_RECEIVABLE`, `REVENUE_CATERING`, `SALES_TAX_PAYABLE`, and `STRIPE_CLEARING`.

Every posted transaction has a sync status. The first schema includes `ledger_sync_outbox`. QuickBooks and Xero, when they are built, read that outbox.

## Credentials and callers

Geek-POS stores, per client account, the PayPal and Stripe credentials that receive that client's money, including a connected-account or partner id. Geek-Accounting stores, per book, that client's QuickBooks and Xero OAuth tokens. Each application refreshes its own tokens. The secrets stay in that application's secret store.

OrderStack Catering and Geek Receptionist authenticate to both applications with OpenIddict client credentials. A caller may name only a client account it has been granted. A catering charge for another client's account is refused.

## Order

1. Geek-POS exists on its own. Stripe is the first connector, so webhook verification and the idempotency key are part of the charge interface from the start. PayPal is the second connector on that same interface. The HTTP in `PayPalRest.cs` is adapted to it. Live receptionist billing stays on its current PayPal path until Geek-POS can take the same charge.
2. Geek-Accounting exists on its own, on the GnuCash book, account, transaction, and split, including the chart template, the same-book constraints, and `ledger_sync_outbox`.
3. After OrderStack Catering is working, catering calls both. Geek Receptionist calls Geek-POS for the charges it already makes.
4. QuickBooks and Xero follow, and they read the outbox.
