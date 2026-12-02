# Better Cater Deep-Dive Design Teardown

Research date: December 2, 2026. This teardown extends the baseline profile in `caterzen_bettercater_flexcatering.md` (which already establishes Better Cater's San Francisco HQ, 2011 founding by Anthony Franco, 5-person named leadership team, bootstrapped status, and headline Plus/Premium pricing). All vendor documentation and marketing claims are labeled **(vendor claim)**; independent evidence is separated from vendor copy, and pre-2023 reviews are explicitly dated.

**Key architectural context discovered in this research:** As of late 2026, Better Cater is operating **two parallel product generations** — **Better Cater Classic** (legacy app) and a **rebuilt "new version" (v2)** whose public Help Center was verified in August–September 2026 — [Payments page](https://www.bettercater.com/payments/); [Help Center](https://www.bettercater.com/help/). Several conflicts between Better Cater's pricing page, third-party directories, and user reviews trace directly to feature-parity gaps between Classic and the new version.

---

## Information Architecture & the "Single Event Record" Model

### Takeaway
Better Cater's new version organizes the entire app around **seven top-level navigation areas** (`Dashboard`, `Calendar`, `Events`, `CRM`, `Catalog`, `Kitchen`, `Reports`) plus a profile-anchored `Settings` drawer, all converging on a **single Event record** with a tabbed workspace and a persistent right-hand `Event Totals` rail. A lightweight parent **"Booking"** grouping lets multi-day jobs (e.g., rehearsal dinner + wedding + brunch) roll up into a Combined BEO without duplicating the client or venue.

### Cited Findings
- **Top-level navigation (new version, verified Aug–Sep 2026):**
  - `Dashboard` — default landing page showing `Upcoming events` (client, guest count, date, status), `Awaiting confirmation` counts, unpaid balances ("who still owes you money"), open `Tasks` (overdue count highlighted in red), and a top-right `New event` button **(vendor claim)** — [Dashboard overview](https://www.bettercater.com/help/dashboard-overview/).
  - `Calendar` — monthly calendar color-coded by event status (purple = Inquiry, amber = Tentative, blue = Confirmed, green = Completed, red = Cancelled) plus gray non-event `Notes` (deliveries, repairs, closures); clicking a day shows all scheduled events/notes, with `Create new event` and `Add note` actions **(vendor claim)** — [Calendar overview](https://www.bettercater.com/help/calendar-overview/).
  - `Events` — filterable list with `Upcoming`, `Past`, and `All` views, search bar, and an `Actions` column containing duplicate (overlapping squares) and delete (trash) icons **(vendor claim)** — [Duplicate an event](https://www.bettercater.com/help/duplicate-an-event/).
  - `CRM` — sub-nav holding `Leads` (plus embeddable `Lead Forms`), `Clients`, `Contacts`, and `Tasks` (shared team follow-up list grouped by due date) **(vendor claim)** — [Add and track leads](https://www.bettercater.com/help/add-and-track-leads/); [Clients overview](https://www.bettercater.com/help/clients-overview/); [Help Center](https://www.bettercater.com/help/).
  - `Catalog` — sub-nav holding sellable items: Menu Items (organized by `Item Groups`), `Packages`, `Rentals` (equipment catalog), and `Staff` (staff roles) **(vendor claim)** — [Calculate food cost](https://www.bettercater.com/help/build-and-price-your-menu/); [Create a staff role](https://www.bettercater.com/help/create-a-staff-role/); [Help Center](https://www.bettercater.com/help/).
  - `Kitchen` — sub-nav holding back-of-house costing entities: `Ingredients` (with Vendors and Purchase records) and `Recipes` (including nested sub-recipes) **(vendor claim)** — [Calculate food cost](https://www.bettercater.com/help/build-and-price-your-menu/); [Add a recipe to a menu item](https://www.bettercater.com/help/add-a-recipe-to-a-menu-item/).
  - `Reports` — multi-event date-range PDF generator (5 aggregate reports) **(vendor claim)** — [Reports overview](https://www.bettercater.com/help/reports-overview/).
  - `Profile icon (top right) → Settings` — split by a horizontal divider: user-level `Profile`, `Account`, `Password`, and `Billing` above the divider; company-level `Business Location`, `Contract Templates`, `Note templates`, `Service Charge & Gratuity`, `Tax Settings`, `Item Groups`, `Event types`, `Additional Fees & Discounts`, `Payment terms`, `Calendar Feed`, and `API keys` below the divider **(vendor claim)** — [Settings overview](https://www.bettercater.com/help/settings-overview/).
- **Core entity relationships:**
  - `Client` (billing entity: company, organization, or individual) has a one-to-many relationship with `Contacts` (people; one marked `Primary`, optional `Billing email` override on Client). A `Contact` can be attached to multiple `Clients` ("helps when a contact changes jobs") **(vendor claim)** — [Clients overview](https://www.bettercater.com/help/clients-overview/); [Add a client](https://www.bettercater.com/help/add-a-client/).
  - `Lead` converts in one step into `Contact` + `Client` + `Event`, retaining a `Conversion details` card linking back to the created contact and event **(vendor claim)** — [Add and track leads](https://www.bettercater.com/help/add-and-track-leads/).
  - `Booking` → `Event(s)`: Most jobs are 1:1, but multi-service weekends attach sibling events via `Add event to this booking`, sharing one client/contact header on a Combined BEO **(vendor claim)** — [Duplicate an event](https://www.bettercater.com/help/duplicate-an-event/); [BEO feature page](https://www.bettercater.com/features/beo/).
  - `Vendor` → `Ingredient` (with dated Purchases) → `Recipe` (and nested `Sub-Recipe`) → `Menu Item` (assigned to 1 `Item Group` + 1 `Tax Category`) → `Package` (bundle of Menu Items) → `Event` **(vendor claim)** — [Calculate food cost](https://www.bettercater.com/help/build-and-price-your-menu/); [Add a recipe to a menu item](https://www.bettercater.com/help/add-a-recipe-to-a-menu-item/).
- **Anatomy of the single Event screen:**
  - Horizontal tab bar inside an event: `Details`, `Menu`, `Staff`, `Rentals`, `Billing`, `Files`, and event notes (the dashboard overview also mentions `notes` alongside `billing, menu, staff, rentals`) **(vendor claim)** — [Create an event](https://www.bettercater.com/help/create-your-first-event/); [Duplicate an event](https://www.bettercater.com/help/duplicate-an-event/); [Dashboard overview](https://www.bettercater.com/help/dashboard-overview/).
  - Persistent right-hand `Event Totals` rail: updates live as items/charges are added; displays itemized tax lines (or a `Tax exempt` badge), financial totals, `Create proposal`, and `Create report` actions **(vendor claim)** — [Create an event](https://www.bettercater.com/help/create-your-first-event/); [Setting up taxes](https://www.bettercater.com/help/setting-up-taxes/); [Run the event day](https://www.bettercater.com/help/run-the-event-day/).
- **Exact fields captured on an Event record:**
  - Client & assigned Contact (dropdown appears when client has >1 contact) — [Add a client](https://www.bettercater.com/help/add-a-client/).
  - Event Name (optional; auto-assigned an event number if left blank) — [Create an event](https://www.bettercater.com/help/create-your-first-event/).
  - Event Type (selected from Settings > Event types, e.g., Wedding, Birthday, Cookout) — [Settings overview](https://www.bettercater.com/help/settings-overview/).
  - Event Date, Start Time, and End Time (optional) — [Create an event](https://www.bettercater.com/help/create-your-first-event/); [Calendar Feed](https://www.bettercater.com/help/see-events-in-google-outlook-apple-calendar/).
  - Guest Count (optional; leaving it blank omits the event from guest totals and prints `"Count not set"` on production sheets) — [Create an event](https://www.bettercater.com/help/create-your-first-event/); [Reports overview](https://www.bettercater.com/help/reports-overview/).
  - Status (`Inquiry`, `Tentative`, `Confirmed`, `Completed`, `Cancelled`; defaults to `Inquiry`; never auto-changes on payment) — [Track event status](https://www.bettercater.com/help/track-event-status/).
  - Event Venue (venue name and address; optional) — [Create an event](https://www.bettercater.com/help/create-your-first-event/); [Run the event day](https://www.bettercater.com/help/run-the-event-day/).
  - Location (for multi-location Premium accounts) — [Duplicate an event](https://www.bettercater.com/help/duplicate-an-event/).
  - PO # (optional; resets on duplication) — [Dashboard overview](https://www.bettercater.com/help/dashboard-overview/); [Duplicate an event](https://www.bettercater.com/help/duplicate-an-event/).
  - Event Timeline rows (Item Name, Date, Time, Internal Notes; Event Start Time automatically forms a default row) — [Build a BEO](https://www.bettercater.com/help/build-a-beo/); [Run the event day](https://www.bettercater.com/help/run-the-event-day/).
  - Notes (`Internal notes` for crew and `Client-facing notes` for proposals/invoices, optionally inserted from `Note templates`) — [Settings overview](https://www.bettercater.com/help/settings-overview/).
  - Pricing/legal controls on Details/Billing: Service Charge, Gratuity, Additional Fees & Discounts, Tax Zone, Tax Exempt toggle, Contract Terms, Payment Terms, and attached Files — [Create an event](https://www.bettercater.com/help/create-your-first-event/); [Duplicate an event](https://www.bettercater.com/help/duplicate-an-event/); [Setting up taxes](https://www.bettercater.com/help/setting-up-taxes/).
- **Venue database contradiction:** Better Cater's pricing page advertises `"Venue database & manager"` **(vendor claim)**, yet the new-version Help Center (`CRM`, `Catalog`, `Settings`) contains no Venue database guide, and a November 2026 Capterra reviewer specifically complained: *"I wish there were more databases inside the program, like a place to store venue information"* — [Pricing](https://www.bettercater.com/pricing/); [Help Center](https://www.bettercater.com/help/); [Capterra reviews](https://www.capterra.com/p/121288/Better-Cater/reviews/).

### Inferences
- Separating `Catalog` (sell-side: Menu Items, Packages, Rentals, Staff) from `Kitchen` (cost-side: Ingredients, Recipes) is a very clean mental model for operators: a new caterer can sell immediately out of `Catalog` with manual item costs and adopt `Kitchen` costing progressively later without refactoring their menus.
- The Venue database discrepancy strongly suggests either a Classic-only feature not yet ported to v2 or a very minimal free-text venue field on the Event record rather than a first-class reusable Venue entity with dock/load-in instructions, contacts, and room capacities.

### Gaps
- **Dietary / allergen notes:** No dedicated structured dietary or allergen field on the Event or Menu Item record was documented in any public Help Center guide. Dietary requirements are only mentioned as an example custom field on Lead Forms (which copies into unstructured Event `Internal Notes`) and as ad-hoc `Print notes` on kitchen reports — [Add and track leads](https://www.bettercater.com/help/add-and-track-leads/); [Reports overview](https://www.bettercater.com/help/reports-overview/).
- **Service style (plated / buffet / drop-off / cocktail):** No structured `Service Style` enum field was documented on Event Details; it is unclear if operators encode this via `Event types` or free-text notes.
- **Floor plans:** One November 2026 Software Advice reviewer claimed *"I wanted a program that covered all aspects of event planning, down to the floor plan, and Better Cater had that"* — [Software Advice](https://www.softwareadvice.com/catering/better-cater-profile/) — but zero vendor pages or help guides mention a floor-plan tool (possibly referring to attaching floor-plan PDFs on the `Files` tab, or a Classic feature).

---

## Step-by-Step Core Workflows

### Takeaway
Better Cater enforces a strict linear flow — **Lead Form/Manual Lead → 1-Click Conversion → Event Workspace (Menu/Staff/Rentals/Charges) → Single Draft Proposal + Online Acceptance → Multi-Invoice Billing + Void-Only Payment Ledger → On-Demand PDF Production Suite** — intentionally keeping status transitions and payment reminders manual rather than automated.

### Cited Findings
1. **Inquiry & Lead Capture (`CRM > Leads` & Lead Forms)**
   - Caterers create embeddable or linkable Lead Forms (`New form` → title → configure standard fields as `Hidden`, `Optional`, or `Required` → add custom fields such as venue, event type, budget, dietary needs, referral source → copy `Public link` or embed snippet) **(vendor claim)** — [Add and track leads](https://www.bettercater.com/help/add-and-track-leads/).
   - Manual phone/email inquiries use `Add lead`, where **First name is the only required field** so staff can save mid-call (Last name is required only at conversion) **(vendor claim)** — [Add and track leads](https://www.bettercater.com/help/add-and-track-leads/).
   - Lead statuses: `New`, `Converted`, or `Closed` (closed leads stay archived under `All`). Clicking `Convert` creates the `Contact` (name/email), `Client` (company), and `Event` (name/date/guest count), copies lead notes and custom form answers into Event `Internal Notes`, and opens the new Event immediately **(vendor claim)** — [Add and track leads](https://www.bettercater.com/help/add-and-track-leads/).
2. **Creating an Event & Building the Menu (`Events > New event` → `Menu`, `Staff`, `Rentals` tabs)**
   - Creating directly from `Dashboard`, `Calendar`, or `Events` searches existing clients (matching client name, contact name, or contact email) or creates a new client inline; leaving `Company name` blank creates an individual client named after the contact **(vendor claim)** — [Add a client](https://www.bettercater.com/help/add-a-client/); [Create an event](https://www.bettercater.com/help/create-your-first-event/).
   - **Menu & Packages:** Add individual `Menu Items` or pre-built `Packages` on the `Menu` tab. Packages show a single priced line to the client while exposing all underlying dishes/quantities to staff. Any dish inside a per-person package can be pinned via `Quantity calculation → Set amount` (e.g., `1` wedding cake regardless of headcount) or left blank until final counts arrive (`Count not set`) **(vendor claim)** — [Set a package item to a set amount](https://www.bettercater.com/help/set-amount-package-item/); [Calculate food cost](https://www.bettercater.com/help/build-and-price-your-menu/).
   - **Staff & Rentals:** `Staff` roles are configured in `Catalog > Staff` as either `Hourly` or `Flat Rate` with `Default Price`, `Default Cost`, fixed `Staffing & Labor` tax category, and default toggles (`Gratuity Eligible` ON, `Service Charge Eligible` ON, `Tax Exempt` OFF) **(vendor claim)** — [Create a staff role](https://www.bettercater.com/help/create-a-staff-role/). `Rentals` (tables, chairs, linens, chafers) live in `Catalog > Rentals` and are added by quantity on the event's `Rentals` tab **(vendor claim)** — [Help Center](https://www.bettercater.com/help/); [Run the event day](https://www.bettercater.com/help/run-the-event-day/).
3. **Pricing, Taxes, Service Charges, Gratuity & Discounts**
   - **Taxes (`Settings > Tax Settings`):** Built on three primitives: `Tax Rates` (percentage, optional Jurisdiction, `Effective From` / `Effective To` dates), `Tax Categories` (9 built-in: `Food`, `Non-Alcoholic Beverages`, `Alcohol`, `Equipment & Rentals`, `Service Charge`, `Administrative Fee`, `Staffing & Labor`, `Gratuity`, `Delivery Fee` — first 6 default taxable, last 3 default untaxed), and `Service Zones` (geographic bundles of active rates; each event uses one zone, or toggles `Tax exempt`) **(vendor claim)** — [Set up your account](https://www.bettercater.com/help/set-up-your-account/); [Setting up taxes](https://www.bettercater.com/help/setting-up-taxes/).
   - **Service Charge & Gratuity (`Settings > Service Charge & Gratuity`):** Two distinct configurable lines (starter defaults: Service Charge `20%` auto-added to new events; Gratuity `18%` off by default). Each specifies `Display Name`, `Percentage`, `Tax Category`, `Tax Exempt` flag, and `Add to every new event` toggle, and either can be removed per event **(vendor claim)** — [Set up your account](https://www.bettercater.com/help/set-up-your-account/).
   - **Additional Fees & Discounts (`Settings > Additional Fees & Discounts`):** Reusable charges/credits (delivery, setup/breakdown, rush fee, repeat-client discount) supporting `Percentage` or `Fixed amount`, `Calculate on` (before tax or after tax), `Service charge eligible`, `Gratuity eligible`, and `Applies to Categories` (e.g., Food or Alcohol only) **(vendor claim)** — [Settings overview](https://www.bettercater.com/help/settings-overview/).
4. **Proposals & Client Acceptance / E-Signature (`Event Totals > Create proposal`)**
   - Each booking holds **only one draft proposal at a time** (re-clicking opens the existing draft). Configurable fields: `Document Title` (default `Proposal`, overridable to `Quote` or `Estimate`), `Valid Until` (defaults to +30 days), and sticky `Display options` (e.g., toggle unit prices and descriptions on/off) with live side-by-side desktop preview **(vendor claim)** — [Send a proposal](https://www.bettercater.com/help/send-a-proposal/).
   - Sending prefills Client `Billing email` (falling back to the event's assigned Contact email), allows comma-separated recipients, custom email message, and an `"Include a link to review and accept online"` checkbox (or PDF-only / local download) **(vendor claim)** — [Send a proposal](https://www.bettercater.com/help/send-a-proposal/).
   - **Acceptance & e-signature:** Clients open the link (mobile-friendly) and sign/accept online. Marketing shows lifecycle timestamps (`Sent` → `Opened by client` → `Signed` with signer name/date/audit record); upon acceptance, status flips to `Accepted`, the caterer receives an email alert, and the PDF carries the acceptance stamp **(vendor claim)** — [Send a proposal](https://www.bettercater.com/help/send-a-proposal/); [Proposals feature page](https://www.bettercater.com/features/proposals/); [Pricing](https://www.bettercater.com/pricing/). An aggregator claims Classic e-signatures ran via Signable — [akta.pro](https://akta.pro/company-profiles/000klwg/better-cater).
5. **Deposits, Invoicing & Payment Ledger (`Event > Billing tab`)**
   - `Payment terms` in Settings default final payment due dates relative to the event date (on event date, or X days before/after) **(vendor claim)** — [Settings overview](https://www.bettercater.com/help/settings-overview/).
   - `Create invoice` defaults `Amount` to current balance due, provides quick-fill buttons (`10%`, `25%`, `50%` when nothing is paid yet; `Full balance` reset), `Due date` (defaults to event date), editable `Document title` (`Invoice`, `Statement`), and Display options. Multiple invoices can exist on one booking (e.g., deposit invoice then final balance invoice). Clicking `Resend` recomposes the **same invoice number** with updated balances rather than spawning a duplicate invoice **(vendor claim)** — [Create and send an invoice](https://www.bettercater.com/help/create-and-send-an-invoice/).
   - `Record payment` logs payments against either the booking or a specific invoice (`Payment amount`, `Payment date`, `Payment method`: Cash, Check, Credit card, Bank transfer, Other; optional `Deposit` label checkbox; `Notes` for check #). Overpayments record as a credit. **Payments are never deleted, only voided** (remaining visible with a `Voided` tag) **(vendor claim)** — [Record a deposit or payment](https://www.bettercater.com/help/record-a-payment/).
   - Recording full payment does **not** automatically change event status (`Confirmed` → `Completed` is manual) **(vendor claim)** — [Track event status](https://www.bettercater.com/help/track-event-status/).
6. **Event-Day BEOs, Kitchen/Packing/Shopping Lists, Recipe Sheets, Labels & Post-Event Reports**
   - **Single-event `Create report` drawer (from `Event Totals`):** Splits into **Operational** (`Banquet event order (BEO)`, `Kitchen report`, `Packing list`, `Shopping list`, `Recipe sheets`) and **Financial** (`Profit analysis`, `Sales tax`), plus `Combined BEO` for multi-event bookings — all ending in `Generate & download PDF` with ephemeral `Print notes` **(vendor claim)** — [Run the event day](https://www.bettercater.com/help/run-the-event-day/); [BEO feature page](https://www.bettercater.com/features/beo/).
   - **BEO structure:** Prints Logo → Event name, date, guest count, client, contact, venue & address → `Internal Notes` → `Event Timeline` (always prints because event start time is a row) → `Menu Items` → `Packages` → `Rental Items` → `Staff Requirements` → `Financial Summary`. Empty sections auto-omit. Toggles: `Include financials` and `Include internal notes` (unchecking internal notes strips both the top section and the timeline's internal-notes column for venue-safe copies) **(vendor claim)** — [Run the event day](https://www.bettercater.com/help/run-the-event-day/). *Minor vendor contradiction:* the BEO marketing page says *"Pricing stays off it by default,"* whereas the August 2026 Help Center says *"Leave Include financials checked to print pricing and totals. Uncheck it for a kitchen or crew copy"* — [BEO feature page](https://www.bettercater.com/features/beo/); [Run the event day](https://www.bettercater.com/help/run-the-event-day/).
   - **Packing list:** Event Timeline → `Food & Beverage Items` → `Equipment & Rentals` → `Staff Required`, each with a clipboard checkbox. Automatically **deduplicates** a dish appearing both standalone and inside a package into one summed row with a `"From:"` attribution line **(vendor claim)** — [Run the event day](https://www.bettercater.com/help/run-the-event-day/).
   - **Kitchen report:** Single-event or multi-event date range; lists menu item, description, Quantity/Total (plus per-event breakdown lines when multi-event), and a blank `Preparation Notes` write-in box pre-filled with recipe batch/container math (e.g., `"12 batches (10 ea per batch)"` or `"28 platters"`) **(vendor claim)** — [Run the event day](https://www.bettercater.com/help/run-the-event-day/); [Reports overview](https://www.bettercater.com/help/reports-overview/); [Add a recipe to a menu item](https://www.bettercater.com/help/add-a-recipe-to-a-menu-item/).
   - **Shopping list:** Alphabetical buying checklist with checkboxes, source dishes, `Qty Needed` (recipe unit), `Purchase Qty` (converted to buying pack, e.g., `35 lb` flour → `0.7 sack`), and `Vendor`. Staples (salt, oil) can be hidden via `Leave off shopping lists` while still counting in recipe cost **(vendor claim)** — [Reports overview](https://www.bettercater.com/help/reports-overview/). *Minor internal doc contradiction:* One section of `Reports overview` states *"Ingredients only reach this list through a recipe, so a menu item with no recipe contributes nothing to it,"* while another paragraph on the same page states *"Dishes with a recipe are broken into ingredients; a dish without one is listed as itself"* — [Reports overview](https://www.bettercater.com/help/reports-overview/).
   - **Recipe sheets:** Scaled prep cards showing `"Make: 28 platters"` (or batches) with ingredient quantities and prep instructions scaled to the event count **(vendor claim)** — [Add a recipe to a menu item](https://www.bettercater.com/help/add-a-recipe-to-a-menu-item/); [BEO feature page](https://www.bettercater.com/features/beo/).
   - **Multi-event post-event reports (`Reports` top nav):** Date range + Status filter (default `Confirmed` + `Completed`) → 5 PDFs: `Kitchen report`, `Shopping list`, `Profit analysis` (Gross profit/margin + breakdown by Tax Category + separate `Additional Fees` lines; excludes Cancelled events even if checked, excludes taxes/after-tax fees, and calls out how many lines lack costs and their revenue), `Sales tax` (By tax rate + By event), and `Event totals` (date-ordered sales ledger). All reports read live **events**, not invoices/payments **(vendor claim)** — [Reports overview](https://www.bettercater.com/help/reports-overview/).
   - **Duplicating / repeat orders:** `Events > Duplicate` copies client, contact, guest count, venue, menu/packages, rentals, staff, charges, timeline (shifted to new date, same times of day), notes, terms, and tax settings, while resetting name (`"Copy of ..."`), status (`Inquiry`), PO #, invoices/proposals/payments, and attached files **(vendor claim)** — [Duplicate an event](https://www.bettercater.com/help/duplicate-an-event/).

### Inferences
- Better Cater's `Resend` invoice behavior (recomputing the current balance under the same invoice number) and void-only payment ledger are thoughtful accounting-safe patterns worth adopting in OrderStack Catering, avoiding the duplicate-invoice clutter common in SMB tools.
- The absence of automated status progression (signing a proposal or paying a deposit does not auto-flip `Inquiry`/`Tentative` → `Confirmed`) and absence of automated deposit/balance reminder sequences reflect deliberate simplicity, but represent an automation gap OrderStack Catering can beat with configurable workflow rules.

### Gaps
- **Order / food labels:** Listed on the pricing page (`Order labels`), GetApp (`food labels`), and October 2026 HoneyBook comparison blog (`Food labels`) — [Pricing](https://www.bettercater.com/pricing/); [GetApp](https://www.getapp.com/customer-management-software/a/better-cater/); [Better Cater vs. HoneyBook](https://www.bettercater.com/better-cater-vs-honeybook-which-is-better-for-caterers/) — yet absent from the new-version `Create report` Help Center drawer (`Run the event day`). No details on label dimensions, printer formats (thermal vs Avery sheets), or fields printed were publicly available.
- **Recurring orders:** Advertised on the pricing page (`Edit, duplicate & recurring orders`), but the new-version Help Center only documents manual one-at-a-time `Duplicate an event`, explicitly noting *"Duplicating is one event at a time"* — [Pricing](https://www.bettercater.com/pricing/); [Duplicate an event](https://www.bettercater.com/help/duplicate-an-event/). Whether true recurring series generation exists in v2 or only in Classic could not be confirmed.
- **Unlimited BEO templates:** Listed on the pricing page (`Unlimited BEO templates`), whereas the v2 Help Center describes a single standardized BEO PDF with `Include financials`, `Include internal notes`, and `Print notes` toggles — [Pricing](https://www.bettercater.com/pricing/); [Build a BEO](https://www.bettercater.com/help/build-a-beo/).

---

## Change Propagation, Snapshots & Versioning

### Takeaway
Better Cater uses a **"live-read for operational counts, immutable-snapshot for financial history"** model: changing guest count immediately cascades to per-person menu items, totals, and all newly generated PDFs, while historical item costs, prices on duplicated events, and used tax rates are deliberately frozen so past financials never silently drift.

### Cited Findings
- **What propagates automatically:**
  - Updating `Guest Count` on `Event > Details` immediately recalculates all per-person menu items, per-person packages, `Event Totals`, and the next generated BEO, Kitchen report, Packing list, Shopping list, and Recipe sheets **(vendor claim)** — [Run the event day](https://www.bettercater.com/help/run-the-event-day/).
  - Recording a new `Ingredient` purchase price immediately recalculates all linked `Recipes`, parent `Recipes` (via sub-recipes), `Catalog Menu Items`, and `Catalog Packages` **(vendor claim)** — [Calculate food cost](https://www.bettercater.com/help/build-and-price-your-menu/).
  - Switching an event's `Tax zone` immediately rebuilds the event's tax lines from that zone's rates **(vendor claim)** — [Setting up taxes](https://www.bettercater.com/help/setting-up-taxes/).
- **What intentionally stays pinned / snapshotted:**
  - **Event item costs:** Adding an item snapshots its cost on that day. Subsequent ingredient price changes do **not** alter existing events unless the user clicks `Refresh costs` on the event's `Billing` tab (which updates internal cost/profit without changing client price) **(vendor claim)** — [Add a recipe to a menu item](https://www.bettercater.com/help/add-a-recipe-to-a-menu-item/).
  - **Catalog price changes & duplicated events:** Updating a Catalog price does not rewrite duplicated events; duplicated events carry the original event's exact unit prices (though tax lines rebuild for the new date) **(vendor claim)** — [Duplicate an event](https://www.bettercater.com/help/duplicate-an-event/).
  - **Used tax rates:** Once a tax rate is used on any event, its percentage locks (`Tax Rate Locked`); changing rates going forward requires creating a new rate and reassigning the Service Zone **(vendor claim)** — [Setting up taxes](https://www.bettercater.com/help/setting-up-taxes/).
  - **Rentals, Staff, and Set-amount package items:** Do **not** auto-scale when Guest Count changes; operators adjust tables/servers manually, and set-amount items (e.g., 1 cake) stay fixed **(vendor claim)** — [Run the event day](https://www.bettercater.com/help/run-the-event-day/); [Set a package item to a set amount](https://www.bettercater.com/help/set-amount-package-item/).
- **Document freshness & versioning:**
  - Production documents are stateless on-demand PDF renders, not versioned living files: *"The new PDF is the event as it stands now, so hand that one out and throw the old print away"* and *"Previously downloaded or emailed documents still need to be replaced and communicated appropriately"* **(vendor claim)** — [Run the event day](https://www.bettercater.com/help/run-the-event-day/); [Better Cater vs. HoneyBook](https://www.bettercater.com/better-cater-vs-honeybook-which-is-better-for-caterers/).
  - The BEO feature page claims *"When the timeline shifts, Better Cater even flags the schedule for a re-check"* **(vendor claim)** — [BEO feature page](https://www.bettercater.com/features/beo/) — though no Help Center article documents how this flag renders.

### Inferences
- The snapshot-vs-cascade boundary in Better Cater is remarkably well-engineered for real accounting and kitchen operations (especially `Tax Rate Locked`, `Refresh costs` opt-in, and non-scaling rentals/staff). OrderStack Catering should replicate these exact immutability boundaries while adding what Better Cater lacks: **explicit BEO/proposal revision numbers (`Rev 2`), highlighted change diffs for the kitchen ("+15 guests since Thu 2pm"), and live web BEO links** so kitchen staff don't accidentally cook from stale printouts.

### Gaps
- No public documentation confirms whether Better Cater maintains an internal event activity/audit log (beyond e-signature timestamps and voided payment history) or allows restoring prior versions of a proposal or event.

---

## Recipe & Food Costing Depth

### Takeaway
Better Cater implements a clean four-tier costing chain (`Ingredient Purchase` → `Recipe / Sub-Recipe` → `Menu Item` → `Package / Event Profit`) with purchase-unit conversion and container-based kitchen scaling (`1 batch fills 2 platters`), but lacks advanced culinary inventory features like trim/waste yield percentages (AP vs. EP) and stock-on-hand tracking.

### Cited Findings
- **Ingredient & purchase costing (`Kitchen > Ingredients`):** Each ingredient defines a `Name`, `Base unit` (e.g., `lb`, `oz`, `ea`), and optional `Vendor`. Costing is purchase-driven: users enter `"I bought [qty] [pack name]"` (e.g., `2 cases`), `"Each one has [base units]"` (e.g., `12 dz`), and `"Total paid"` (`$95.76`), from which Better Cater computes a dated `Cost per unit` (`$3.99/dz`) and stores the pack conversion so Shopping Lists output `Purchase Qty` (e.g., `35 lb` → `0.7 sack`) **(vendor claim)** — [Calculate food cost](https://www.bettercater.com/help/build-and-price-your-menu/); [Reports overview](https://www.bettercater.com/help/reports-overview/).
- **Batch recipes & sub-recipes (`Kitchen > Recipes`):** Each recipe has `Name`, `Yield Quantity`, `Yield Unit` (weight like `8 lb` or count like `10 ea`), optional `Notes` and `Photo`, and a `Components` table accepting both `Ingredients` and nested `Sub-Recipes` (sauces, dressings, stocks, spice mixes). `Total Cost` and `Cost per Unit` auto-calculate from components, with an escape hatch to switch `Calculation Method` to `Manual cost` **(vendor claim)** — [Add a recipe to a menu item](https://www.bettercater.com/help/add-a-recipe-to-a-menu-item/).
- **Container / pan scaling (`Batch fills`):** Recipes include an optional `Batch fills` row (e.g., `1 batch fills 2 platters`), which switches the Kitchen Report and Recipe Sheets from generic batches to real kitchen containers (`"Make: 28 platters"`) and supports rounding up to containers **(vendor claim)** — [Add a recipe to a menu item](https://www.bettercater.com/help/add-a-recipe-to-a-menu-item/); [Run the event day](https://www.bettercater.com/help/run-the-event-day/).
- **Menu item & package margin roll-up:** Linking a `Menu Item` to a `Recipe` locks the item's `Cost` field (displaying a lock icon and recipe name) and prompts for serving portion when the recipe is measured by weight (e.g., `5 oz` from an `8 lb` batch), displaying `Price`, `Cost`, and `Margin` side by side. `Packages` display `Calculated Cost` next to the caterer's manually set package price **(vendor claim)** — [Add a recipe to a menu item](https://www.bettercater.com/help/add-a-recipe-to-a-menu-item/); [Calculate food cost](https://www.bettercater.com/help/build-and-price-your-menu/).
- **Event & multi-event profitability:** Each event's `Billing` tab displays `Your profit` after food, rental, and labor costs; multi-event `Profit analysis` breaks down Revenue, Cost, Profit, and Margin by Tax Category plus Additional Fees, and flags uncosted lines so missing costs don't silently inflate margins **(vendor claim)** — [Add a recipe to a menu item](https://www.bettercater.com/help/add-a-recipe-to-a-menu-item/); [Reports overview](https://www.bettercater.com/help/reports-overview/).
- **Independent validation:** A May 2026 Connecteam review praised Better Cater's ingredient-based costing, sub-recipes, and manual cost overrides, and an August 2026 Software Advice reviewer (4-year user) called recipe costing combined with event management a standout strength — [Connecteam](https://connecteam.com/catering-management-software-solutions/); [Software Advice](https://www.softwareadvice.com/catering/better-cater-profile/reviews/).

### Inferences
- The `Batch fills` container mapping (`1 batch = 2 platters / hotel pans`) and purchase-pack conversion (`I bought 2 cases, each has 12 dz`) are unusually practical UX touches that directly mirror how catering chefs think — worth adopting in OrderStack Catering.

### Gaps
- **AP/EP yield loss (trim/cook shrinkage):** No documentation mentions raw-to-cooked or trim-loss percentage fields on ingredients or recipes.
- **Rapid recipe builder & partial quantities:** Both appear on the pricing page — [Pricing](https://www.bettercater.com/pricing/) — without detailed workflow explanations in the new Help Center.
- **Full unit conversion matrix:** Exact supported unit families (e.g., volume-to-weight density conversions like cups to lbs) are not publicly documented.

---

## Online Payments: Resolving the "Coming Soon" vs. Live Payments Conflict

### Takeaway
The contradiction is **fully resolved**: online payment processing (card, debit, and ACH via **Swipesum**) is live **only in Better Cater Classic**, while in the **rebuilt new version (v2)** online invoice payments remain **"Coming soon"** as of late 2026 (requiring manual payment logging or an external payment link in the meantime).

### Cited Findings
- **Vendor's dedicated Payments page (`bettercater.com/payments/`):** Explicitly carries the notice: *"Payment processing runs in Better Cater Classic. Sign in to Classic to set it up, or ask us below."* **(vendor claim)** — [Catering Payment Processing](https://www.bettercater.com/payments/).
- **Processor & payment methods (Classic):** Backed by **Swipesum** (not Stripe). Supports major credit cards, debit cards, and ACH bank transfers via `"pay now"` links embedded on invoices, with an auto-filled onboarding application promising instant approval **(vendor claim)** — [Catering Payment Processing](https://www.bettercater.com/payments/).
- **New version status (late 2026):** Both the homepage and pricing page state: *"Coming soon: Online payments — clients pay deposits and balances straight from the invoice. Included in both plans when it ships"* **(vendor claim)** — [Homepage](https://www.bettercater.com/); [Pricing](https://www.bettercater.com/pricing/).
- **Independent corroboration (Sep–Nov 2026):**
  - `foodbusinessapps.com` (reviewed Sep 29, 2026) explicitly noted both facts: Swipesum pay-now links for card/ACH exist, while the homepage lists online payments as *"coming soon in the new version"* — [foodbusinessapps.com](https://foodbusinessapps.com/sites/site/better-cater).
  - Sagnik Bhattacharya's Oct 27 / Nov 15, 2026 teardown of catering quote software confirmed online deposit payments were still marked coming soon on Better Cater's site, noting caterers must use an external processor link as a stop-gap — [sagnikbhattacharya.com](https://sagnikbhattacharya.com/blog/caterers-quote-software-turn-enquiries-quotes).
  - The new-version Help Center (`Record a deposit or payment`, verified Aug 23, 2026) documents **only manual payment recording** (Cash, Check, Credit card, Bank transfer, Other) with no online checkout flow — [Record a deposit or payment](https://www.bettercater.com/help/record-a-payment/).
  - A November 2026 Capterra reviewer remarked: *"The credit card acceptance process could be improved"* — [Capterra reviews](https://www.capterra.com/p/121288/Better-Cater/reviews/).
  - An aggregator (`akta.pro`) reported "Better Cater Payments" launched in February 2025 (likely referring to the Classic Swipesum integration) — [akta.pro](https://akta.pro/company-profiles/000klwg/better-cater).

### Inferences
- Because Better Cater is mid-transition from Classic to v2, new customers signing up on the v2 codebase in late 2026 currently lack one-click "sign proposal + pay deposit" checkout — one of the highest-impact conversion moments in catering. OrderStack Catering (built by a POS company with native payments expertise) can turn integrated proposal-to-deposit payment (card + ACH + saved card on file) into an immediate advantage.

### Gaps
- **Processing fees / rates:** Better Cater does **not** publish card or ACH processing fees anywhere on its site, stating only *"competitive processing rates, on par with industry leaders"* and *"negotiated rates"* — [Catering Payment Processing](https://www.bettercater.com/payments/). Whether surcharge/convenience-fee pass-through is supported is also unpublished.

---

## Client-Facing Experience

### Takeaway
Clients interact with Better Cater exclusively through **branded transactional emails, PDF attachments, and a lightweight online proposal review-and-accept link** — there is **no authenticated client portal** for order history, self-service headcount edits, or re-ordering.

### Cited Findings
- **Branding controls (`Settings > Business Location`):** Caterers upload a **Logo** (falls back to printed business name if blank) and select a single **Brand Color**, which styles document headings and the buttons on client emails and online proposal pages. Business name, phone, email, Tax ID, and address print on proposals, invoices, and reports **(vendor claim)** — [Settings overview](https://www.bettercater.com/help/settings-overview/); [Help Center](https://www.bettercater.com/help/).
- **Proposal presentation & customization:**
  - Editable document title (`Proposal`, `Quote`, `Estimate`), `Valid Until` date, reusable `Contract Templates` (one marked `Default`), reusable `Client-facing notes`, and sticky `Display options` (show/hide unit prices, quantities, descriptions) **(vendor claim)** — [Send a proposal](https://www.bettercater.com/help/send-a-proposal/); [Settings overview](https://www.bettercater.com/help/settings-overview/).
  - **Grouping constraint:** While `Item Groups` organize internal catalogs and event menus into courses (hors d'oeuvres, entrees, desserts), *"A proposal prints all of it under one Food and Beverage heading"* **(vendor claim)** — [Settings overview](https://www.bettercater.com/help/settings-overview/).
- **Delivery & online acceptance:** Outbound emails include the PDF attached plus an optional `"Review and accept"` button opening a mobile-friendly web acceptance page; once accepted, the PDF stamps the client's name and acceptance date. Invoice emails attach the PDF and display current amount due in the email body **(vendor claim)** — [Send a proposal](https://www.bettercater.com/help/send-a-proposal/); [Create and send an invoice](https://www.bettercater.com/help/create-and-send-an-invoice/).
- **No client portal:** Neither the pricing page, feature pages, nor any Help Center guide describes a client login portal for viewing past orders, downloading past invoices, or submitting headcount/menu changes.
- **Email archive discrepancy:** The pricing page advertises `Email archive` **(vendor claim)** — [Pricing](https://www.bettercater.com/pricing/) — but the new-version Help Center has no guide for email archiving or two-way inbox syncing, and notes caterers can download PDFs to send from their own inbox if preferred — [Send a proposal](https://www.bettercater.com/help/send-a-proposal/).
- **Independent user feedback on proposals:** A November 2026 G2 reviewer praised *"attractive proposals that are easy to edit and customize"* — [G2](https://www.g2.com/compare/better-cater-vs-caterease) — whereas an older March 2020 reviewer complained *"Emailing and customizing proposals from the system was not easy and didn't look that great"* — [Capterra reviews](https://www.capterra.com/p/121288/Better-Cater/reviews/).

### Inferences
- Proposal aesthetics appear to have improved significantly in the v2 rebuild compared to 2018–2020 reviews, yet PDF layout customization remains intentionally constrained (logo + one accent color + display checkboxes + single `Food and Beverage` proposal heading) rather than a freeform block editor like Curate or HoneyBook.

### Gaps
- Actual rendered PDF screenshots or HTML samples of v2 proposals/BEOs could not be inspected directly via text fetch.
- Whether `Email archive` is a Classic-only feature or a hidden tab inside v2's `Billing` / `Client` record is not documented publicly.

---

## Pricing Details (Late 2026)

### Takeaway
Better Cater maintains simple, add-on-free pricing with identical catering tools on both tiers — **Plus ($83/mo annual, $99/mo monthly)** and **Premium ($125/mo annual, $149/mo monthly)** — gating only locations, lead forms, e-signature volume, support tier, and API access, plus **$20–$25/mo per additional user**.

### Cited Findings
- **Full late-2026 tier matrix** (closing the missing Premium monthly price gap from `caterzen_bettercater_flexcatering.md`):
  - **Plus:** `$83/mo` billed annually (`$996/yr`) or `$99/mo` monthly — 1 location, 3 lead forms, 10 e-signatures/month, email support, no API access **(vendor claim)** — [Pricing](https://www.bettercater.com/pricing/).
  - **Premium:** `$125/mo` billed annually (`$1,500/yr`) **(vendor claim)** — [Pricing](https://www.bettercater.com/pricing/) — or **`$149/mo` billed monthly** (independently verified on Better Cater's pricing page on Oct 27 and re-checked Nov 15, 2026; the live page uses a JS toggle that defaults to annual) — [sagnikbhattacharya.com](https://sagnikbhattacharya.com/blog/caterers-quote-software-turn-enquiries-quotes). Includes up to 3 locations, unlimited lead forms, unlimited e-signatures, priority support, and API access.
  - **More than 3 locations:** Custom quote required (per baseline profile and pricing page).
  - **Additional users:** 1 user (account owner) included; extra team members cost `$20/mo` (annual) or `$25/mo` (monthly) **(vendor claim)** — [Pricing](https://www.bettercater.com/pricing/).
- **No paid add-ons:** All catering modules (recipes, food costing, BEOs, kitchen/packing/shopping reports, rentals, staff, lead forms) are included in both plans, and online payments are promised as *"Included in both plans when it ships"* **(vendor claim)** — [Pricing](https://www.bettercater.com/pricing/).
- **Trial, onboarding, and billing terms:** 30-day full-access free trial (no credit card), 60-day full money-back guarantee, no setup/maintenance fee, free menu & client list migration (reply to welcome email), month-to-month or annual with upgrades/downgrades effective next pay period, paid online via Visa/Mastercard/Amex only (no PayPal, no POs, no phone orders) **(vendor claim)** — [Pricing](https://www.bettercater.com/pricing/).
- **Historical price trajectory (context):** A January 2016 Reddit user recalled paying `~$40/month` for Better Cater — [r/KitchenConfidential (2016)](https://www.reddit.com/r/KitchenConfidential/comments/42sp88/catering_software_helpdiscussion/) — showing roughly a 2x–2.5x price increase over a decade alongside the v2 modernization.

### Inferences
- A 4-person single-location caterer on Plus annual pays `$83 + 3 × $20 = $143/mo` (`$174/mo` monthly); on Premium annual with 5 users across 3 locations it is `$125 + 4 × $20 = $205/mo` — still materially cheaper than CaterZen (with $499 setup) or Flex Catering (with add-ons), though per-seat fees narrow the gap for larger teams.

### Gaps
- Pricing for 4+ locations is not published.
- Whether unused monthly e-signatures on Plus (10/mo cap) roll over or hard-block sending new contracts was not found.

---

## Integrations & API

### Takeaway
Integrations are Better Cater's thinnest layer: outside of a **one-way ICS calendar feed**, **Swipesum in Classic**, and a **Premium-tier API key page described as letting other software "read your account,"** Better Cater lists **zero native accounting, POS, delivery, staffing, marketplace, or Zapier integrations** and publishes no public API docs.

### Cited Findings
- **Calendar integration (`Settings > Calendar Feed`):** Not a two-way API sync — it is a **one-way ICS subscription URL** compatible with Google Calendar, Apple Calendar, Outlook, or any ICS reader. Each team member gets an individual secret URL carrying the whole business calendar (with `Regenerate Token` to revoke). Feed entries include event name, guest count, status, client + email, location, venue, link back to the event, `[Note]` calendar notes, past events, and cancelled events (only archiving removes an event). Events without an end time default to the last timeline item or 2 hours. Refresh cadence is controlled by the calendar app (hours to a full day) **(vendor claim)** — [Calendar Feed guide](https://www.bettercater.com/help/see-events-in-google-outlook-apple-calendar/).
- **Payments:** Swipesum (Classic only; coming soon in new version) — [Catering Payment Processing](https://www.bettercater.com/payments/).
- **Accounting:** **No native QuickBooks Online, Xero, or MYOB integration** is listed anywhere on Better Cater's site or Help Center. Bookkeeping is strictly manual PDF handoff (`Sales tax` and `Event totals` PDFs: *"hand it to whoever does your books"*) — [Reports overview](https://www.bettercater.com/help/reports-overview/); [foodbusinessapps.com](https://foodbusinessapps.com/sites/site/better-cater).
- **POS, marketplaces, delivery, Zapier:** None named on `bettercater.com` — [Pricing](https://www.bettercater.com/pricing/); [foodbusinessapps.com](https://foodbusinessapps.com/sites/site/better-cater).
- **API (`Settings > API keys`, Premium only):** The Settings guide summarizes the API keys page as: *"Keys that let other software read your account. Most caterers never need this page."* **(vendor claim)** — [Settings overview](https://www.bettercater.com/help/settings-overview/); [Pricing](https://www.bettercater.com/pricing/). No public developer portal, endpoint reference, webhook specification, or authentication guide was found on `bettercater.com` or across public web search — corroborated by [akta.pro](https://akta.pro/company-profiles/000klwg/better-cater).

### Inferences
- The phrasing *"Keys that let other software read your account"* implies Better Cater's API is primarily read-oriented (or very early-stage/private) rather than a full bidirectional webhook/integration platform.
- Lack of QuickBooks/Xero sync, CSV exports on reports, POS integration, and ezCater intake leaves a massive operational integration gap for any growing restaurant or corporate caterer.

### Gaps
- API endpoints, rate limits, write capabilities, webhook support, and authentication scheme (Bearer vs API-key header) are undocumented publicly.
- No confirmation of whether CSV/Excel export exists anywhere inside the app (every documented report in `Reports overview` outputs PDF only).

---

## User Voice (2023–2026), Feature Requests & Churn Signals

### Takeaway
Better Cater scores **4.7–4.8/5** across Gartner sites and G2 in late 2026 on the strength of **simplicity, food-cost-to-quote speed, value, and unusually responsive hands-on support**, while its lowest sub-score is **Functionality (4.4/5)** — reflecting recurring complaints about limited reports, missing databases (venues), cumbersome dynamic catalog updates, payment friction, no native mobile app, and historical churn among pros who "grew out of it."

### Cited Findings
- **Review aggregates as of late 2026:**
  - **Capterra:** 4.8/5 (41 reviews; updated Nov 9, 2026); Ease of use 4.8, Customer Service 4.7 — [Capterra reviews](https://www.capterra.com/p/121288/Better-Cater/reviews/).
  - **Software Advice:** 4.8/5 (41 reviews; 85% 5-star, 7% 4-star, 7% 3-star, 0% 1–2 star); Ease of Use 4.8, Customer Support 4.7, Value for Money 4.6, **Functionality 4.4** — [Software Advice](https://www.softwareadvice.com/catering/better-cater-profile/).
  - **GetApp:** 4.8/5 (36 reviews; 90% positive; 9.05/10 likelihood to recommend; updated Nov 2026) — [GetApp](https://www.getapp.com/customer-management-software/a/better-cater/).
  - **G2:** 4.7/5 (8 reviews); Meets Requirements 9.8/10, Ease of Use 9.0/10, Support 9.0/10, Ease of Setup 8.8/10, Catering feature 10.0/10 — [G2 comparison](https://www.g2.com/compare/better-cater-vs-caterease).
  - **Solicitation bias note:** Multiple November 2026 reviews on Software Advice and G2 carry the disclosure *"This reviewer was invited by the software vendor to submit an honest review"* (e.g., Sheri A., Aaron B.), indicating an active late-2026 review collection campaign — [Software Advice](https://www.softwareadvice.com/catering/better-cater-profile/).
- **What users praise (2025–2026):**
  - **Speed & single-tool consolidation:** *"a task that used to take 30 minutes now takes 10"* (James C., G2 Nov 2026); *"gives me a price per plate, and combines my labor costs at the end"* (Sheri A., Nov 2026); keeps processes consistent across departments for a mid-size operator (Sally P., Nov 2026) — [G2](https://www.g2.com/compare/better-cater-vs-caterease); [Software Advice](https://www.softwareadvice.com/catering/better-cater-profile/).
  - **Client history & event recall:** *"how easy it is to create a customer database, and how quickly I can pull up notes from past events along with each customer's preferences"* (Aaron B., 5+ year user, Nov 2026) — [Software Advice](https://www.softwareadvice.com/catering/better-cater-profile/).
  - **Founder-grade customer support & rapid iteration:** A 10-year restaurant user (Jul 2026, organic review) got a support reply at 2 AM and a report setting fixed live right after hanging up the phone; an Oct 2026 switcher from Caterease & Google Workspace praised *"One of the few software groups that listens to requests and implements helpful updates"* — [Software Advice reviews](https://www.softwareadvice.com/catering/better-cater-profile/reviews/); [Capterra reviews](https://www.capterra.com/p/121288/Better-Cater/reviews/).
  - **Multi-venue / in-house + offsite & fixed fee:** Restaurant group EIGHT4NINE & Willie's Modern Fare (51–200 employees, May 2025) praised managing both private event rooms and offsite weddings; Moe J. (Jun 2025) praised the *"fixed fee"*; Reddit user `u/bitcoinchurro` (Aug & Sep 2026) praised multi-location value and multi-year loyalty — [Software Advice reviews](https://www.softwareadvice.com/catering/better-cater-profile/reviews/); [Software Advice vs HoneyCart](https://www.softwareadvice.com/catering/better-cater-profile/vs/honeycart/); [r/restaurant (Sep 2026)](https://www.reddit.com/r/restaurant/comments/1m5jh5m/anyone_know_of_a_solid_largescale_catering/); [r/catering (Aug 2026)](https://www.reddit.com/r/catering/comments/1u6cu2e/catering_software/).
- **Complaints, feature requests & churn ("grow out of it"):**
  - **2026 feature requests & friction:**
    - Missing internal databases (specifically a **venue database**), wanting **more reports**, and wanting **more client communication templates** (Nov 2026) — [Capterra reviews](https://www.capterra.com/p/121288/Better-Cater/reviews/).
    - **Dynamic menu catalog management is cumbersome** when menus change frequently (Aaron B., Nov 2026) — [Software Advice](https://www.softwareadvice.com/catering/better-cater-profile/).
    - **Credit card acceptance process** needs improvement (Nov 2026) — [Capterra reviews](https://www.capterra.com/p/121288/Better-Cater/reviews/).
    - **No native mobile app** — browser-only mobile web UI criticized in Connecteam's May 2026 hands-on review — [Connecteam](https://connecteam.com/catering-management-software-solutions/).
    - **Heavy initial menu setup** (Nov 2026) and needing workarounds for businesses doing more than pure catering (Aug 2026) — [Software Advice reviews](https://www.softwareadvice.com/catering/better-cater-profile/reviews/).
    - *"Minor operational features"* still in progress during late-2026 rollout (Fred C., Oct 2026) — [Software Advice reviews](https://www.softwareadvice.com/catering/better-cater-profile/reviews/).
  - **Historical churn / "grew out of it" pattern (2018–2020, dated):**
    - Mark B. (Mar 2020, 3/5 on Better Cater; cross-posted on Caterease Capterra) churned from Better Cater → Caterease → Curate: *"Great for beginners, lacks features for pros ... Needed more reports/better reporting. Emailing and customizing proposals from the system was not easy and didn't look that great. Needs a more comprehensive recipe/ingredient management program ... We grew out of it"* — [Capterra Better Cater](https://www.capterra.com/p/121288/Better-Cater/reviews/); [Capterra Caterease](https://www.capterra.com/p/2280/Caterease/reviews/).
    - Older reviewers also cited *"NO CUSTOMIZATION AT ALL"* / inability to make event-specific menu modifications (May 2018) and inability to reorder event menus (Aug 2019) — [Software Advice reviews](https://www.softwareadvice.com/catering/better-cater-profile/reviews/).

### Inferences
- Better Cater sits in a very specific sweet spot: operators who find Caterease / Total Party Planner bloated and expensive love Better Cater's speed, while high-volume or luxury full-service caterers churn toward Curate/Caterease/Flex once they need bespoke visual proposals, richer reporting, accounting/POS sync, or online ordering.
- Notice the sharp turnaround in user perception of product velocity between 2020 (*"showed no signs of advancing the product"*) and 2025–2026 (*"listens to requests and implements helpful updates"*), directly mirroring the v2 rebuild.

### Gaps
- **Trustpilot:** No Better Cater Trustpilot profile or reviews surfaced in web search.
- **Facebook caterer groups:** Private group discussions are not indexed publicly and could not be retrieved.
- **Independent YouTube reviews/walkthroughs:** No third-party YouTube demos or user reviews of Better Cater surfaced (only Better Cater's own Help Center embedded videos exist, referenced in Help Center transcripts).
- **2023–2024 review window:** Very few reviews from 2023–2024 appeared on the top review pages; the recent review surge is heavily concentrated in May 2025–November 2026.

---

## Team Size, Release Cadence & Product Roadmap Signals

### Takeaway
Better Cater appears to be a **~5-person bootstrapped team** currently executing its **largest product transformation since 2011** — rolling out a ground-up v2 platform in 2025–2026 alongside Better Cater Classic, backed by newly filmed Help Center tutorials (Aug–Sep 2026) and active comparison marketing (Oct 2026), with **online invoice payments** as the primary visible roadmap item.

### Cited Findings
- **Team size:** Better Cater's `Our Team` page names 5 people across all functions: Founder (Anthony Franco), Director of Marketing (Steve Franco), Product Manager (John Sanchez), Engineering Manager (Vadim Shevchenko), and Customer Success Manager (Johana Martinez) **(vendor claim)** — [Our Team (cited in baseline profile)](https://www.bettercater.com/our-team/). Better Cater's LinkedIn company page is lightly maintained (40 followers; automated aggregator text lists 1 employee and a `$2.4M` revenue estimate — low reliability compared to the vendor's named 5-person team) — [LinkedIn](https://linkedin.com/company/better-cater).
- **2026 product & documentation cadence (v2 launch signals):**
  - The entire public Help Center (`bettercater.com/help/`) carries fresh verification timestamps from **August–September 2026** (e.g., `Build a BEO` Aug 4, 2026; `Create & send invoice` & `Record payment` Aug 23, 2026; `Settings overview` & `Reports overview` Sep 5, 2026; `Calculate food cost` Sep 10, 2026; `Send a proposal` Sep 27, 2026), each paired with freshly scripted 4–6 minute YouTube walkthroughs — [Build a BEO](https://www.bettercater.com/help/build-a-beo/); [Settings overview](https://www.bettercater.com/help/settings-overview/); [Calculate food cost](https://www.bettercater.com/help/build-and-price-your-menu/); [Send a proposal](https://www.bettercater.com/help/send-a-proposal/).
  - Active competitor comparison publishing in **October 2026** authored by Steve Franco (e.g., Better Cater vs. HoneyBook on Oct 25, 2026; Better Cater vs. Pxier in Oct 2026) — [Better Cater vs. HoneyBook](https://www.bettercater.com/better-cater-vs-honeybook-which-is-better-for-caterers/); [Better Cater vs. Pxier](https://www.bettercater.com/better-cater-vs-pxier-2026-which-catering-software-is-better/).
  - **Parallel Classic vs. New Version migration:** Payment processing explicitly instructs users to *"Sign in to Classic to set it up"* while the new version marks online payments *"Coming soon"* — [Catering Payment Processing](https://www.bettercater.com/payments/); [Pricing](https://www.bettercater.com/pricing/).
- **Visible roadmap signals:**
  - **Online payments in v2** (deposits and balances directly from invoices, included on both plans) is the only explicitly advertised upcoming feature **(vendor claim)** — [Pricing](https://www.bettercater.com/pricing/).
  - **No AI features** are marketed anywhere on Better Cater's site as of late 2026 — corroborated independently by [sagnikbhattacharya.com](https://sagnikbhattacharya.com/blog/caterers-quote-software-turn-enquiries-quotes).
  - **No public changelog or roadmap URL** (`bettercater.com/changelog` etc.) was found.

### Inferences
- A ~5-person team maintaining both Better Cater Classic and shipping a v2 rewrite explains almost every anomaly observed in late 2026: high-touch founder support, rapid iterative fixes for vocal users, freshly verified Help Center docs, AND glaring parity gaps (online payments still "coming soon" in v2, pricing page listing Classic capabilities like Venue manager / Order labels / Recurring orders / Email archive that are absent from v2 docs, and zero third-party POS/accounting connectors).
- For **OrderStack Catering**, Better Cater v2 is an excellent benchmark for **core event/catalog/recipe information architecture and clean financial immutability**, while its Classic-to-v2 transition leaves wide-open differentiation in: (1) native online deposit/balance checkout + POS payment reconciliation, (2) QuickBooks/Xero & native POS menu/KDS sync, (3) BEO revision tracking & live digital crew views, (4) structured dietary/allergen & venue records, (5) online drop-off ordering & client portal, and (6) multi-location scale beyond 3 sites.

### Gaps
- Total engineering headcount (contractors/offshore devs under Vadim Shevchenko) and exact launch date of the v2 rewrite are not publicly disclosed.
- No public release notes, changelog archive, or target ship date for v2 online payments was found.
