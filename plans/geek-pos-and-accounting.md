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

A charge names an amount, a reference, and the client account that receives the money.

Online payment is required. PayPal and Stripe each complete a payment from a link or a checkout, and the paid amount is recorded against that reference. A card reader at a till is a later use of the same two connectors.

Geek Receptionist keeps its tier plans (`PAYPAL_PLAN_STARTER`, `PAYPAL_PLAN_STANDARD`, `PAYPAL_PLAN_PRO`, `PAYPAL_PLAN_PREMIUM`) and its overage rule (`GR-OVERAGE-{id}`). Those rules call Geek-POS. The PayPal HTTP behavior to reuse is one token request and one call, with no retry, as in `GeekBackend/GeekAPI/Services/Voice/Billing/PayPalRest.cs`. There is no Stripe client in the tree. Live receptionist billing stays where it is until Geek-POS can take the same charge.

ERPNext POS is not this application. A POS Invoice there posts stock and a general ledger inside ERPNext.

## Geek-Accounting

GnuCash is the basis. The interface is a Book, an Account, a Transaction, and a Split. One book is one client. A transaction's splits balance or the post fails. The application keeps its own database. One deployment holds many books.

`libgnucash` is GPL-2.0-or-later. It is not linked into GeekAPI, and the C engine is not copied into GeekBackend.

Akaunting, Frappe Books, LedgerSMB, and ERPNext's ledger are not this application.

QuickBooks and Xero are connectors on this interface, added after OrderStack Catering is working. Catering does not call them. An entry already in the book is what those connectors send on.

## Order

1. Geek-POS exists on its own, with online PayPal and online Stripe.
2. Geek-Accounting exists on its own, on the GnuCash book, account, transaction, and split.
3. After OrderStack Catering is working, catering calls both.
4. QuickBooks and Xero follow that.
