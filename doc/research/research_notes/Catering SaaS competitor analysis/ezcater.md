# ezCater — Competitor Profile (as of December 2, 2026)

> Scope: ezCater (ezcater.com), its marketplace, its caterer-side software (formerly **ezManage**, now branded **Partner Portal**; formerly **ezOrdering**, now **Online Ordering**; **Dispatch**, formerly ezDispatch), **Meal Program** (formerly **Relish by ezCater**), and **ezCater Enterprise** / food spend management (the corporate program). Written to inform OrderStack Catering product design.
>
> **Naming note for the report writer:** ezCater's 2026 restaurant documentation consistently uses "Partner Portal" (partnerportal.ezcater.com) and "Online Ordering." Older docs (2024 API guide, Olo integration doc, a March 2026 BBB response) still say "ezManage" and "ezOrdering." Treat ezManage = Partner Portal and ezOrdering = Online Ordering. — [ezCater 2026 Getting Started Guide (PDF)](https://1703639.fs1.hubspotusercontent-na1.net/hubfs/1703639/Solutions%20enablement/2026%20Getting%20Started%20Guide.pdf); [FlashCater, Nov 9 2026](https://www.flashcater.com/blog/ezcater-fees-explained) ("Online Ordering product, the one that used to be called ezOrdering")
>
> **Source quality key:** "Vendor" = ezCater/Uber marketing or docs. "Third-party guide" = blogs from competing catering-software vendors (FlashCater, Orderitto, Katalyst, Caterer VA, WhatsTable, dev.family). These have a commercial interest in making ezCater look expensive, but they quote ezCater's partner help center with check dates, and their figures agree with ezCater's own 2026 PDF. "Independent" = press, review sites, Reddit, BBB.

---

## 1. Company background (founding, HQ, funding, valuation, acquisitions, leadership, scale)

### Takeaway
ezCater is a Boston-based company founded in 2007. It raised about $425M, reaching a $1.6B valuation in December 2021. On **October 6, 2026, Uber agreed to acquire it for $2.3B in cash**. As of mid-November 2026 the deal was still **pending regulatory approval**, and I found no report that it had closed. ezCater says it has **140,000+ restaurants**, **$2.5B+ trailing-12-month gross bookings** growing in the high teens, an **average order value above $400**, and non-GAAP operating profitability. It sold its catering back-office subsidiary, MonkeyMedia, to Valsoft in May 2025.

### Cited Findings
**Founding and leadership**
- Co-founded in 2007 in Boston by Stefania Mallett (CEO) and Briscoe Rodgers. — [Wikipedia](https://en.wikipedia.org/wiki/EzCater); [NRN, Oct 6 2026](https://www.nrn.com/restaurant-technology/uber-to-acquire-ezcater-for-2-3b)
- Mallett stepped down as CEO after 16 years and stayed on the board. Ashwin Raj, a former Amazon and Lyft executive, became CEO effective Aug 14, 2023. — [ezCater press release, Jul 11 2023](https://www.ezcater.com/company/press-release/ashwin-raj-named-ceo-of-ezcater/); [Boston Globe, Oct 6 2026](https://www.bostonglobe.com/2026/10/06/business/ezcater-acquired-uber-eats/)
- Raj "abruptly" left in January 2025, about 18 months into the role. CFO Nihad Rahman became interim CEO in January 2025 and was named permanent CEO on May 20, 2025. Sean Stanton was named CFO. — [Boston Globe](https://www.bostonglobe.com/2026/10/06/business/ezcater-acquired-uber-eats/); [ezCater press release, May 20 2025](https://www.ezcater.com/company/press-release/ezcater-appoints-nihad-rahman-as-ceo/)

**Funding and valuation**
- TechCrunch says ezCater was "bootstrapped for seven years before raising its first $4 million round in 2014." — [TechCrunch, Oct 6 2026](https://techcrunch.com/2026/10/06/uber-is-spending-2-3b-to-get-into-catering/). **Conflict:** Wikipedia says Mallett and Rodgers raised a $2.7M Series A in 2011. — [Wikipedia](https://en.wikipedia.org/wiki/EzCater)
- $100M Series D in June 2018. Total funding was then $170M, with about 400–470 employees. — [WBUR, Jul 24 2018](https://www.wbur.org/news/2018/07/24/ezcater-buys-french-company); [VentureBeat, Jul 24 2018](https://venturebeat.com/commerce/bostons-ezcater-acquires-paris-gocater-to-fuel-international-expansion)
- $150M Series D-1 in 2019, co-led by Lightspeed Venture Partners and GIC. — [ezCater press release, Dec 15 2021](https://www.ezcater.com/company/press-release/ezcater-raises-100-million-to-scale-corporate-food-solutions-and-redefine-food-for-work/)
- $100M Series D-2 in December 2021, led by SoftBank Vision Fund 2. Other investors included Quadrille, GIC, ICONIQ Growth, Insight Partners, and Invus. Post-money valuation was **$1.6B** and total funding **$425M**. — [ezCater press release](https://www.ezcater.com/company/press-release/ezcater-raises-100-million-to-scale-corporate-food-solutions-and-redefine-food-for-work/); [Reuters, Dec 15 2021](https://www.reuters.com/markets/us/softbank-backs-food-startup-ezcater-100-mln-funding-round-2021-12-15/). CB Insights lists $420.16M across 12 rounds, a small discrepancy. — [CB Insights](https://www.cbinsights.com/company/ezcater/financials)
- After the 2021 round, ezCater "began reviving stalled plans for an IPO. But that never materialized." — [NRN](https://www.nrn.com/restaurant-technology/uber-to-acquire-ezcater-for-2-3b)

**COVID shock**
- Revenue fell 85% at the start of COVID. ezCater then pivoted from one-off meetings to "full corporate food solutions." — [ezCater press release, Dec 2021](https://www.ezcater.com/company/press-release/ezcater-raises-100-million-to-scale-corporate-food-solutions-and-redefine-food-for-work/)
- In April 2020 it laid off more than 400 staff across its Boston, Denver, Paris, and Vancouver offices. — [Wikipedia](https://en.wikipedia.org/wiki/EzCater)

**Acquisitions and divestitures**
- **GoCater** (Paris), acquired July 24, 2018. It was ezCater's first acquisition and gave it about 200 catering partners in France and Germany. — [ezCater press release](https://www.ezcater.com/company/press-release/ezcater-acquires-gocater-to-expand-globally/); [WBUR](https://www.wbur.org/news/2018/07/24/ezcater-buys-french-company)
- **MonkeySoft Solutions ("MonkeyMedia")**, Vancouver, founded 2002. It makes cloud catering-management software for restaurant chains: online ordering, order management, sales and lead management, and financial reporting. ezCater acquired it in 2019 (CB Insights dates it March 27, 2019). — [Reuters](https://www.reuters.com/markets/us/softbank-backs-food-startup-ezcater-100-mln-funding-round-2021-12-15/); [CB Insights](https://www.cbinsights.com/company/ezcater/financials)
- **Monkey was sold to Valsoft on May 1, 2025** (terms undisclosed). It continues to operate independently. — [Valsoft press release](https://www.valsoftcorp.com/news/valsoft-corporation-expands-into-restaurant-technology-with-the-acquisition-of-monkeysoft); [Canadian Lawyer](https://www.canadianlawyermag.com/cl-plus/deals/2892). Monkey is still listed as an ezCater integration partner ("best for restaurants using catering-specific software… from order flow through fulfillment"). — [ezCater blog, Aug 7 2026](https://www.ezcater.com/lunchrush/restaurant/introducing-ezcaters-menu-api-integration/)
- **Relish was built in-house, not acquired.** ezCater launched "Relish by ezCater" in 2020 for individually packaged employee meals. — [Wikipedia](https://en.wikipedia.org/wiki/EzCater). It is now branded "**Meal Program formerly Relish**." — [ezCater Enterprise page](https://www.ezcater.com/company/corporate-solutions/). (Tracxn lists "Relish" as a separate 2007 company "founded by Briscoe Rodgers." This looks like a data artifact of Relish being an ezCater product. — [Tracxn](https://tracxn.com/d/companies/relish/__BTE_IQuvROL6Wgl09HyZddLskSzqHuVaPBElYLbzmsM))

**Uber acquisition (pending)**
- Uber's 10-Q says the agreement was signed Oct 5, 2026. It was announced Oct 6 as an all-cash deal valued at $2.3B, "expected to close in the coming months, subject to regulatory approvals." — [Uber IR](https://investor.uber.com/news-events/news/press-release-details/2026/Uber-to-Acquire-ezCater-as-it-Brings-Catering-to-Uber-Eats/default.aspx); [WhatsTable, updated Nov 11 2026](https://whatstable.ai/guides/uber-ezcater-office-catering)
- Uber said ezCater's catering would come to Uber Eats, use Uber for Business relationships, and create courier opportunities. — [ezCater/Uber press release](https://www.ezcater.com/company/press-release/uber-to-acquire-ezcater-as-it-brings-catering-to-uber-eats/). WhatsTable says Uber cites "more than 300,000 companies" using Uber for Business. — [WhatsTable](https://whatstable.ai/guides/uber-ezcater-office-catering)
- No regulator had publicly announced a review as of Oct 8, 2026. — [Food World News, Oct 9 2026](https://www.foodworldnews.com/articles/81611/20261009/ubers-23-billion-ezcater-deal-puts-catering-fees-focus-restaurants-already-paying-higher.htm). There was no closing announcement as of Nov 4 and Nov 11, 2026. — [GigVerge](https://gigverge.com/uber-ezcater-catering-delivery/); [WhatsTable](https://whatstable.ai/guides/uber-ezcater-office-catering). Davis Polk advised ezCater. — [Davis Polk](https://www.davispolk.com/experience/ezcater-2-3-billion-sale-uber)

**Scale (vendor claims)**
- 140,000+ restaurants nationwide. Over $2.5B gross bookings in the trailing twelve months, growing high teens year over year. Profitable on a non-GAAP operating income basis. AOV over $400. — [Uber/ezCater press release, Oct 6 2026](https://www.ezcater.com/company/press-release/uber-to-acquire-ezcater-as-it-brings-catering-to-uber-eats/)
- The 2026 partner guide gives average Marketplace order value as **$430**, with 70% of orders delivered before 12 PM local time. — [ezCater 2026 Getting Started Guide](https://1703639.fs1.hubspotusercontent-na1.net/hubfs/1703639/Solutions%20enablement/2026%20Getting%20Started%20Guide.pdf)
- For comparison, 2018 figures were 60,000 caterers serving 20,000+ US cities and towns. — [WBUR, 2018](https://www.wbur.org/news/2018/07/24/ezcater-buys-french-company)
- Headcount: Tracxn shows 958 employees for the EZCATER, INC. legal entity as of Dec 31, 2024. This is a low-confidence aggregator figure. — [Tracxn](https://tracxn.com/d/companies/relish/__BTE_IQuvROL6Wgl09HyZddLskSzqHuVaPBElYLbzmsM)

### Inferences
- About $2.5B of gross bookings at roughly $430 AOV implies on the order of 5.8M orders per year (inferred arithmetic, not reported).
- At a 15% marketplace commission plus about 3% payment fee, take is likely in the low-to-high teens of gross bookings, depending on channel mix and paid marketing. TechList.ai's "$182M revenue" figure is unsourced and should not be relied on — [TechList.ai](https://techlist.ai/ezcater.com).
- Selling Monkey removed ezCater from the enterprise catering back-office software business. ezCater now positions itself as a demand marketplace plus lightweight order intake, which leaves the back-office catering-management space open to a POS-native product.
- Under Uber, the pressure will plausibly be toward merging catering demand into Uber Eats and Uber for Business. Restaurants already wary of Uber Eats fees may want a neutral, POS-native direct-catering channel. This is speculative until post-close terms are known.

### Gaps
- **No evidence that ezCater acquired Cater2.me** or any similar company; I found no source for this. Known acquisitions are GoCater (2018) and MonkeySoft (2019).
- The current status of GoCater / European operations is unknown. Recent materials describe ezCater as "U.S." only.
- There is no current official count of corporate customers. The 2021–2026 releases give only restaurant counts.
- The Uber deal's closing date and any post-close fee changes were not public as of my sources (latest Nov 11, 2026).

---

## 2. Buyer side: corporate ordering, group orders, meal programs, budgets/policies, invoicing, expense integrations

### Takeaway
ezCater sells buyers four layers:
- **Marketplace ordering** for one-off meetings and events.
- **Group Ordering**, which is link-based: each attendee picks an individually packaged meal under a per-person budget, and the result is one consolidated order and invoice.
- **Meal Program** (formerly Relish), a recurring subsidized employee meal service delivered to the office.
- **Enterprise food spend management**: hard/soft per-person limits, approval workflows, custom checkout fields (cost center), one monthly invoice, SAP Concur receipt and roster sync, and PunchOut to Coupa, Ariba, and Jaggaer.

Buyers pay menu price plus tax, delivery, and an optional tip, with no buyer service fee. The restaurant bears the platform's cost.

### Cited Findings
**Pricing to buyers**
- ezCater tells buyers they pay food and beverage, taxes, a delivery fee, and an optional tip, "with no menu markups, service fees, or platform fees." — [Orderitto, citing ezCater help center, checked Oct 15 2026](https://orderitto.com/blog/how-much-does-ezcater-charge-restaurants); [FlashCater](https://www.flashcater.com/blog/ezcater-fees-explained)
- The tip guideline in ezCater's customer help center is 10% for orders of $100 or more and 15–20% for smaller orders. — [Orderitto](https://orderitto.com/blog/how-much-does-ezcater-charge-restaurants)

**Search and ordering**
- Buyers enter address, date, time, and headcount. Filters include cuisine, dietary needs (vegetarian, vegan, halal, kosher, gluten-free), delivery time, "individually packaged," and "group ordering available." — [ezCater Help Center: search filters](https://help.ezcater.io/en/articles/11400632-how-to-save-time-using-search-filters); [ezCater blog, Jul 30 2026](https://www.ezcater.com/lunchrush/office/group-ordering-on-ezcater/)
- A G2 reviewer (Jul 2026) praised filters by cuisine, dietary needs, and delivery time, and the ability to reorder past meals. — [G2](https://www.g2.com/products/ezcater/reviews)

**Group Ordering (ad hoc)**
- The organizer picks a restaurant, sets delivery or takeout, date/time, address, event name, and an optional per-person budget, then shares a link by text, email, or chat.
- Attendees must sign in or create an ezCater account, add their name, and pick items. Names appear in the organizer's cart, and the organizer reviews and submits one order.
- The organizer sets the cut-off time.
- Sources: [ezCater Help Center, Oct 1 2026](https://help.ezcater.io/en/articles/11400292-how-to-start-a-group-order); [ezCater blog](https://www.ezcater.com/lunchrush/office/group-ordering-on-ezcater/)
- Each meal is individually packaged and labeled, and there is "one consolidated invoice." For multiple offices, the organizer starts a separate group order per address. — [ezCater blog, Feb 11 2026](https://www.ezcater.com/lunchrush/office/how-to-order-individually-packaged-meals-on-ezcater/); [ezCater blog](https://www.ezcater.com/lunchrush/office/group-ordering-on-ezcater/)

**Meal Program (formerly Relish), recurring**
- The company sets the schedule and subsidy, or chooses an unsubsidized option. Employees order from "a rotating variety of local restaurants" through the app or web. Meals are delivered together and individually labeled, and employees are notified on arrival. Admins get a dashboard of orders, delivery status, spend, and custom reports. — [ezCater Recurring Employee Meals](https://www.ezcater.com/company/corporate-solutions/recurring-employee-meals/)
- ezCater recommends a $12–$15 stipend per employee. The subsidy applies automatically at checkout, and employees pay any overage.
- **Subsidies don't cover delivery or tip.** The company pays "the standard $25 Meal Program delivery fee and the tip." — [ezCater Help Center: Meal Program payments](https://help.ezcater.io/en/articles/17275986-meal-program-payments-subsidies-and-taxes)
- Restaurant cut-off for Meal Program is typically 2.5 hours before delivery. — [ezCater blog](https://www.ezcater.com/lunchrush/office/group-ordering-on-ezcater/)

**Enterprise spend management**
- Hard or soft per-person price limits, plus limits on delivery fees.
- Approval workflows and ordering rules.
- Required custom checkout fields such as cost center or department code.
- Real-time spend by team, location, and department.
- One monthly consolidated invoice, and billing history in one place.
- PunchOut procurement to **Coupa, Ariba, and Jaggaer**.
- Source: [ezCater Food Spend Management](https://www.ezcater.com/company/corporate-solutions/food-spend-management/)

**SAP Concur (Enterprise accounts)**
- Free. Supports Expense Standard and Professional, and allows one Concur instance per Enterprise account.
- Completed-order PDF receipts go automatically to Concur's eReceipt API within 24 hours of payment capture. Correction receipts are sent for refunds or updates.
- Roster Sync auto-adds and removes employees from the Concur roster, with filters by department, cost center, or group. Roster Sync is not available for parent-child accounts.
- Concur is **not available for Meal Program**, and receipts paid by credit line are not sent.
- Source: [ezCater Help Center, Oct 21 2026](https://help.ezcater.io/en/articles/16866695-sap-concur-enterprise-how-it-works)

**Support**
- 24/7 customer support is a headline buyer feature. — [Uber/ezCater press release](https://www.ezcater.com/company/press-release/uber-to-acquire-ezcater-as-it-brings-catering-to-uber-eats/)

### Inferences
- Buyer lock-in comes from finance and admin tooling: consolidated invoicing, Concur, PunchOut, and policy controls. That is why caterers say corporate buyers "won't order otherwise." A direct-catering competitor needs at least invoicing on terms, PO/cost-center capture, and receipts formatted for expense tools to win corporate repeat buyers.
- Group Ordering requires every attendee to create an ezCater account, which is a friction point a direct product could remove (for example, with guest links).

### Gaps
- **I found no Expensify integration documentation.** Only SAP Concur is documented. Other expense or accounting integrations for buyers (Ramp, Brex, NetSuite) were not found.
- I didn't find credit-line or net-terms specifics (payment terms, limits) for Enterprise buyers.
- I found no buyer-side price list for Enterprise. The Concur doc says there is "no signup fee for ezCater Enterprise Account."

---

## 3. Caterer side: Partner Portal (ezManage), Online Ordering (ezOrdering), Dispatch and driver tracking

### Takeaway
The Partner Portal (formerly ezManage) is an **order-intake and compliance console** for ezCater-originated orders. It covers:
- accepting, reconfirming, and messaging on orders
- capacity and lead-time settings and auto-accept
- driver assignment and GPS tracking
- operational metrics with escalating store "pauses"
- reviews, sales performance, payouts, and paid marketing programs

**ezCater, not the restaurant, edits the menu**, and changes take about 2 business days. Online Ordering is a white-label ezCater checkout embedded on the caterer's own website at 7% commission. Dispatch is a third-party courier network ezCater manages, in on-demand, automatic, and configured modes.

### Cited Findings
**Portal surfaces** (web at partnerportal.ezcater.com, plus the "ezCater for Restaurants" iOS/Android app)
- *Orders*: view, accept, and review orders; monitor cancellations and rejections; generate reports.
- *Delivery*: check status, assign drivers, create drivers, configure Dispatch, and see delivery metrics.
- *Business Insights*: operational metrics, Reliability Rockstar eligibility, Marketplace performance (menu views, orders, sales), and customer reviews.
- *Engage Customers*: marketing programs, and promotions for Online Ordering.
- *Manage account*: payments, menu update submissions, settings, and team access.
- The app has To Do, Orders, Store, and Account tabs.
- Source: [ezCater 2026 Getting Started Guide](https://1703639.fs1.hubspotusercontent-na1.net/hubfs/1703639/Solutions%20enablement/2026%20Getting%20Started%20Guide.pdf)

**Order acceptance**
- Notifications arrive by text, email, and app push as soon as the order is placed. Accepting within 15 minutes earns "a boost in the search rankings" and avoids automated phone calls.
- Acceptance windows: orders placed more than 24 hours ahead must be accepted within 4 hours; orders placed less than 24 hours ahead within 30 minutes. The target is 100% on-time acceptance.
- Source: [2026 Getting Started Guide](https://1703639.fs1.hubspotusercontent-na1.net/hubfs/1703639/Solutions%20enablement/2026%20Getting%20Started%20Guide.pdf)

**Auto-accept (2026)**
- Orders under a chosen dollar threshold are auto-accepted, combined with a Daily Capacity Limit and "Automatic Temporary Closures" once capacity is reached. — [2026 Getting Started Guide](https://1703639.fs1.hubspotusercontent-na1.net/hubfs/1703639/Solutions%20enablement/2026%20Getting%20Started%20Guide.pdf)
- **Conflict:** the older Olo integration doc says "ezCater cannot support auto acceptance for any of your ezCater orders." — [ezCater API docs: Olo Rails](https://api.ezcater.io/olo-rails-integration). The 2026 guide appears to supersede this, at least for portal-side threshold auto-accept.

**Reconfirmation**
- ezCater sends email/text 24 hours before the event and creates a "Reconfirm" task. If the order isn't reconfirmed, automated phone calls start 4 hours before delivery.
- The order details page lets the caterer accept, print/download, assign a driver or request Dispatch, and message the customer through templated "Self-Service Order Requests."
- Source: [2026 Getting Started Guide](https://1703639.fs1.hubspotusercontent-na1.net/hubfs/1703639/Solutions%20enablement/2026%20Getting%20Started%20Guide.pdf)

**Settings**
- Store details, temporary and holiday closures, capacity limits (default 3 orders per day, which can be split by day-part), hours, lead time, cancellation policy, users and permissions, and notification preferences.
- ezCater's recommendations: 12–24h lead time with a day-before cutoff, first delivery no later than 11 AM, $50–$75 delivery minimum (none for takeout), and a 10–15+ mile radius (under 20 for Dispatch).
- The average ezCater delivery fee is 10% of subtotal.
- Source: [2026 Getting Started Guide](https://1703639.fs1.hubspotusercontent-na1.net/hubfs/1703639/Solutions%20enablement/2026%20Getting%20Started%20Guide.pdf)

**Menus**
- Caterers submit menu, pricing, and photo changes via a form in the Menus tab or by emailing menus@ezcater.com / photos@ezcater.com. — [2026 Getting Started Guide](https://1703639.fs1.hubspotusercontent-na1.net/hubfs/1703639/Solutions%20enablement/2026%20Getting%20Started%20Guide.pdf)
- "You don't build the menu yourself. ezCater transcribes it from a spreadsheet, a link… or a PDF." Simple changes take about 2 business days. — [FlashCater, Nov 2026](https://www.flashcater.com/blog/how-ezcater-works-for-restaurants)
- Integrations (Checkmate, Stream, Deliverect, and the Menu API) can push menus instead. See section 5.

**Operational metrics (targets)**
- Rejected orders < 0.5%, cancellations 0%, on-time self-delivery > 95%, Ready for Dispatch > 95%, order accuracy > 99%, star rating > 4.8, delivery tracking > 99%, on-time acceptance 100%.
- **Untracked or partially tracked deliveries incur a $2.25 fee.** This includes orders delivered by outsourced third-party drivers.
- Source: [2026 Getting Started Guide](https://1703639.fs1.hubspotusercontent-na1.net/hubfs/1703639/Solutions%20enablement/2026%20Getting%20Started%20Guide.pdf)

**Operational Accountability (pauses)**
- Stores falling below standard are paused on the Marketplace. The first pause requires a training course, the second a Partner Ops meeting, and a third within 12 months "can lead to your location being removed."
- Thresholds for stores with 7+ orders in 90 days: a rejection rate above 30% or a cancellation rate above 10% triggers a pause; 5.01–29.99% rejections or 3.01–9.99% cancellations put the store "at risk."
- Low-volume stores (fewer than 6 orders in 90 days) are paused after 3 rejections or 2 cancellations.
- Customer cancellations don't count against the store.
- Source: [2026 Getting Started Guide](https://1703639.fs1.hubspotusercontent-na1.net/hubfs/1703639/Solutions%20enablement/2026%20Getting%20Started%20Guide.pdf)
- **Reliability Rockstar**, evaluated over a rolling 90 days, gives a badge, a search filter, and search boost. — same source

**Reviews and analytics**
- Star ratings and reviews appear in the Store tab and Business Insights.
- The Sales Performance tab shows up to a year of search views, menu views, orders, and sales, plus **conversion versus local competition** and a customer breakdown.
- Delivery reporting covers up to 90 days and can be exported.
- Source: [2026 Getting Started Guide](https://1703639.fs1.hubspotusercontent-na1.net/hubfs/1703639/Solutions%20enablement/2026%20Getting%20Started%20Guide.pdf)

**Self-delivery driver tools**
- Drivers log in by phone number through the app or mobile web. They see order details and on-site contact, mark In-Progress and Completed, call the customer through a masked number, and (in the app) share live GPS and a photo of the setup.
- Drivers can self-assign by scanning the QR code on the printout or texting the order number to 1-855-699-0551.
- Source: [2026 Getting Started Guide](https://1703639.fs1.hubspotusercontent-na1.net/hubfs/1703639/Solutions%20enablement/2026%20Getting%20Started%20Guide.pdf)
- Vendor survey data cited in the guide: 95% / 96% / 91% of orderers want, feel more confident with, or feel less stress with delivery tracking, and 65% prioritize arrival on time or within 15 minutes before the event. — same source (vendor survey, no methodology given)

**Dispatch (ezCater-managed couriers)**
- A nationwide network of third-party courier companies (e.g., Elmas Enterprises, Dlivrd, Zifty, Falcon Express, Senpex), covering up to 20 miles in most metros. The order is routed to the "highest-performing available partner," and ezCater handles issue resolution after handoff.
- Three modes:
  - **On-demand**: request a driver up to 90 minutes before delivery.
  - **Automatic**: every order gets a driver.
  - **Configured**: rules by time window (up to 3 per day), lead time, order size, and distance.
- Live GPS appears in the portal starting 15 minutes before pickup.
- A "Food ready for pickup" step lets the caterer mark the order ready and state the package count, via QR code or app photo.
- Source: [2026 Getting Started Guide](https://1703639.fs1.hubspotusercontent-na1.net/hubfs/1703639/Solutions%20enablement/2026%20Getting%20Started%20Guide.pdf)

**Online Ordering (formerly ezOrdering)**
- A "branded ordering experience on your website… using a white-label version of our software." Links are generated automatically once the restaurant is on the Marketplace, with a brand page plus per-location links.
- Orders land in the same portal. Promotions can be created for direct customers, and the caterer gets access to customer information.
- Sources: [ezCater Online Ordering page](https://www.ezcater.com/company/catering-growth-platform/growth-solutions/online-ordering/); [2026 Getting Started Guide](https://1703639.fs1.hubspotusercontent-na1.net/hubfs/1703639/Solutions%20enablement/2026%20Getting%20Started%20Guide.pdf)
- Requirements: an approved Marketplace menu is required first, and "Prices and fees must match your lowest online pricing for comparable catering." The customer list can be exported, including marketing opt-in status. — [Orderitto, citing help article dated Aug 20 2026](https://orderitto.com/blog/how-much-does-ezcater-charge-restaurants); [FlashCater](https://www.flashcater.com/blog/how-ezcater-works-for-restaurants)

**Support**
- Partners get 24/7 phone, chat, and email (800-488-1803), plus a Help Center, weekly training webinar, video library, and "Partner Learning Lab." — [2026 Getting Started Guide](https://1703639.fs1.hubspotusercontent-na1.net/hubfs/1703639/Solutions%20enablement/2026%20Getting%20Started%20Guide.pdf)

### Inferences
- The Partner Portal is built around **ezCater's reliability standard** (on time, in full, as expected), not around running the caterer's business. Its documented features have no kitchen production or prep sheets, BEOs or event proposals, deposits and contracts, staffing, costing or inventory, or CRM for non-ezCater customers. This is inferred from the absence of these in the 2026 guide, not from an explicit ezCater statement.
- Compliance mechanics drive caterer anxiety: acceptance SLAs, robocalls, pauses, the $2.25 tracking fee, and refund deductions. A POS-native product can turn these SLAs into automation, for example by auto-firing prep tickets at lead time, auto-reconfirming, and pushing driver GPS through the Delivery API.
- Because ezCater controls the menu and changes lag by days, menu drift between POS and ezCater is a real operational risk. A product that keeps the POS menu as the source of truth and syncs it is valuable.

### Gaps
- The exact current Partner Portal feature list beyond the 2026 guide (for example, any AI features or invoice tools) was not found.
- I found no documentation of whether Online Ordering supports deposits, invoicing on terms, or non-delivery event catering.

---

## 4. Fees: commissions, Online Ordering pricing, delivery/Dispatch fees, marketing fees, payment terms

### Takeaway
There is **no signup or monthly fee**. Charges are:
- **15% commission on Marketplace orders and 7% on Online Ordering**, both calculated on **food subtotal plus the restaurant's delivery fee**.
- A **2.99% payment transaction fee** on subtotal, delivery, and tax. Tips are excluded from both.
- **Dispatch: $30 flat for subtotals up to $300, or 10% of subtotal above $300.** On automatic or configured Dispatch, the delivery-fee commission is replaced by a flat $3 (orders under $500) or $5 (orders above $499).
- Optional paid visibility: Rewards at 2–5%, Preferred Partner at 2–20%, and Sponsored Listings and Promos in 16 jurisdictions.

Payouts are weekly by ACH on Tuesdays for the prior Monday–Sunday cycle. Price parity (no markups on ezCater) is the structural rule caterers resent most.

### Cited Findings
**Core rates (vendor, 2026)**
- "Commission: 15% Marketplace | 7% Online Ordering; Payment Transaction Fee: 2.99%." Commission is on "(subtotal + delivery fee)" and the payment fee on "(subtotal + delivery + tax)." Payments are sent weekly on Tuesdays via ACH, with a Monday–Sunday billing cycle. — [ezCater 2026 Getting Started Guide](https://1703639.fs1.hubspotusercontent-na1.net/hubfs/1703639/Solutions%20enablement/2026%20Getting%20Started%20Guide.pdf)
- Independent checks of ezCater's Partner Help Center confirm the same rates, with no signup or monthly fee and tips excluded: Sep 17, 2026 — [FlashCater](https://www.flashcater.com/blog/ezcater-fees-explained); Oct 15, 2026 — [Orderitto](https://orderitto.com/blog/how-much-does-ezcater-charge-restaurants); Oct 16, 2026 — [Caterer VA](https://catererva.com/en/journal/ezcater-fees-for-caterers)
- The delivery fee is in the commission base. The 2021 ezDispatch sheet said "Delivery fees are subject to commission based on the order source (ie. Marketplace base 15%)." The 2020 partner agreement defined the base the same way. — [Katalyst, Sep 10 2026](https://www.katalystos.com/blog/ezcater-commission-what-catering-marketplaces-cost) (flag: 2020/2021 documents; the 2026 guide confirms "15% (subtotal + delivery fee)")
- **Minor discrepancy:** Orderitto notes that the help-page example image shows a $14.41 payment fee on $523.99, which is about 2.75% rather than 2.99%. — [Orderitto](https://orderitto.com/blog/how-much-does-ezcater-charge-restaurants)

**Worked examples (third-party, at published rates)**
- $1,000 pickup order: Marketplace fees total $179.90 (caterer keeps $820.10); Online Ordering fees total $99.90 (caterer keeps $900.10). — [Caterer VA](https://catererva.com/en/journal/ezcater-fees-for-caterers)
- $500 food + $30 delivery + $35 tax: Marketplace fees total $96.39 (19.3% of food); Online Ordering fees total $53.99 (10.8%). — [Orderitto](https://orderitto.com/blog/how-much-does-ezcater-charge-restaurants)

**Dispatch**
- On-demand: "$30 flat fee" for subtotals up to $300, and "10% of subtotal" above $300. The caterer is "responsible for any difference between customer's delivery fee and Dispatch fee," and customer tips go to the delivery partner.
- Automatic and configured Dispatch: "Instead of charging commission on the delivery fee, we charge a flat rate fee… Orders < $500 = $3 fee; Orders > $499 = $5 fee."
- Source: [2026 Getting Started Guide](https://1703639.fs1.hubspotusercontent-na1.net/hubfs/1703639/Solutions%20enablement/2026%20Getting%20Started%20Guide.pdf)

**Other fees and deductions**
- An untracked or partially tracked delivery costs $2.25 per order. — [2026 Getting Started Guide](https://1703639.fs1.hubspotusercontent-na1.net/hubfs/1703639/Solutions%20enablement/2026%20Getting%20Started%20Guide.pdf)
- If the restaurant caused an order issue, the customer compensation "may be taken from the order." If ezCater or its delivery partner caused it, ezCater covers it. Deductions can be disputed in the Partner Portal (FlashCater says within 45 days, with a response in about 2 business days). — [unComped](https://getuncomped.com/guides/ezcater-completed-orders-report); [FlashCater](https://www.flashcater.com/blog/how-ezcater-works-for-restaurants) (third-party, unverified against primary)

**Optional paid marketing**
- **Customer Rewards**: 2–5% of subtotal; a 5% spend gives the customer 5x points (redeemable for ezCater credit or Amazon gift cards). Marketplace only.
- **Preferred Partner Program**: bid 2–20% of subtotal to boost ranking. Requires a 4.0 star rating. The stated goal is first-page placement (top 36).
- **Sponsored Listings** (pay only when a click leads to an order) and **Marketplace Promos** ($10/$15/$20/$25/$50 off, or 5–25% off) are available in AZ, CO, DC, KS, MD, NM, OK, TX, VA, WV, MN, WI, NE, IA, MO, and IL. Full rollout is "TBD."
- Sources: [2026 Getting Started Guide](https://1703639.fs1.hubspotusercontent-na1.net/hubfs/1703639/Solutions%20enablement/2026%20Getting%20Started%20Guide.pdf); [Orderitto](https://orderitto.com/blog/how-much-does-ezcater-charge-restaurants) (Preferred Partner is offered only where Sponsored Listings hasn't replaced it)

**Taxes**
- Sales tax is collected from the customer. In marketplace-facilitator states, ezCater remits it on the caterer's behalf. — [Orderitto](https://orderitto.com/blog/how-much-does-ezcater-charge-restaurants); [2026 Getting Started Guide](https://1703639.fs1.hubspotusercontent-na1.net/hubfs/1703639/Solutions%20enablement/2026%20Getting%20Started%20Guide.pdf)

**Price parity**
- 2020 partner agreement: restaurants must "match the lowest prices and fees you offer customers for that location, whether that be in-store, over the phone or through any other website." — [Katalyst](https://www.katalystos.com/blog/ezcater-commission-what-catering-marketplaces-cost) (2020 document)
- Current help pages (2026): ezCater prices must match the lowest prices on the caterer's own website or other online channels. — [FlashCater](https://www.flashcater.com/blog/how-ezcater-works-for-restaurants)

### Inferences
- The real all-in cost of Marketplace orders is about 19–20% of food on delivered orders, and higher with paid ranking. Reddit users report paying "+/- 18%" before ranking boosts and "an additional 15%" to reach the top 20 (see section 6).
- Online Ordering at 7% + 2.99% (about 10.8% of food on a delivered order) is the exact price point a flat-fee, POS-native direct catering product competes against.
- Price parity makes it hard for caterers to pass ezCater's cost through. A direct channel can only win on price by discounting, and discounting may trigger parity. Treat parity as a constraint when designing any "ezCater customer conversion" feature.

### Gaps
- I couldn't read the current (2026) partner agreement full text. The latest primary contract text found is 2020 (via Katalyst).
- I found no published negotiated or enterprise-brand commission rates. Large chains likely have custom terms, but this is unverified.
- Post-Uber fee changes: none announced as of Nov 11, 2026.

---

## 5. Integrations: POS, middleware, delivery, accounting/expense, APIs

### Takeaway
ezCater has **no direct Toast, Square, or Revel POS integration**. Orders reach a POS through middleware:
- Olo Rails
- Deliverect (which bridges to Toast)
- Checkmate, Otter, Lunchbox, Stream, PAR, and Monkey

Delivery integrations include Cartwheel, Shipday, and FULFLLD. ezCater also has a public GraphQL/webhook API, a Menu API, and a bi-directional Delivery API.

Order data flows **only after the order is accepted in the Partner Portal**. Through Olo, **the customer of record is ezCater** (a masked email and no phone), so the restaurant doesn't receive the end buyer's identity.

### Cited Findings
**Listed partners (Aug 2026)**
- Checkmate: menu syncing and orders.
- Olo: accepted orders flow to Olo Rails, then to the POS.
- Deliverect: multi-channel order aggregation.
- Stream: catering menu build and sync.
- PAR Technology.
- Cartwheel: delivery operations.
- Lunchbox: ordering and guest engagement.
- Monkey: catering-specific software.
- Otter: order centralization.
- Shipday: delivery management.
- FULFLLD: own-fleet dispatch and tracking.
- Source: [ezCater blog, Aug 7 2026](https://www.ezcater.com/lunchrush/restaurant/introducing-ezcaters-menu-api-integration/); [ezCater integrations page](https://www.ezcater.com/company/lp/integrations/)

**Toast**
- "Toast doesn't offer one directly: its help center lists ezCater among partners that aren't available through Toast Partner Integrations." Routes are Olo Rails, Deliverect, or a custom connector built on the ezCater API. — [dev.family](https://dev.family/foodtech/integrations/ezcater) (third-party integrator)
- Deliverect integrates with ezCater (activation typically takes 5–7 days; accepted orders go to the POS; menu publishing is optional and not enabled by default; menu changes take up to 48 hours to appear) and with Toast through Toast Partner Integrations. — [Deliverect: ezCater](https://help.deliverect.com/en/articles/11468795-ezcater-integration-overview); [Toast support: Deliverect](https://support.toasttab.com/en/article/Get-Started-with-Deliverect-Integration); [Deliverect: Toast](https://help.deliverect.com/en/articles/14998452-toast-integration-overview)
- Deliverect's ezCater menu setup requires serving sizes, dietary/allergen/item-type tags, utensils, tax categories, and flags for individually packaged and Relish products. — [Deliverect](https://help.deliverect.com/en/articles/11468795-ezcater-integration-overview)

**Olo Rails details** (ezCater API docs, undated, uses "ezManage" naming)
- The integration is for "sales and inventory reconciliation… not intended for fulfillment purposes," though it can be used for fulfillment "in a limited capacity."
- Orders go to Olo immediately upon acceptance and fire to the POS based on Olo lead-time settings.
- Marketplace and ezOrdering orders transmit. **Direct-entry and Relish orders do not**, and off-menu items are unsupported.
- "The customer for all of these orders is ezCater… The email address passed is an ezCater email… There is no phone number passed."
- The time shown in Olo is the customer's event time, not the driver pickup time.
- Failure causes include store closed, timeouts, basket validation errors, mismatched lead times, throttling, and the POS being offline.
- Source: [ezCater API docs: Olo Rails](https://api.ezcater.io/olo-rails-integration)

**Public API** (May 2024 user guide)
- Setup: create a dedicated ezManage user, generate a one-time token, then create a GraphQL "subscriber" and subscriptions.
- Supported subscriptions: **Order Accepted, Order Cancelled, Menu Updated**. The webhook fires on acceptance, not placement.
- "The exchange of information is one-directional; the API is not built to accommodate any injection of information back into ezManage." It isn't used to accept orders.
- Source: [ezCater Public API User Guide, May 2024 (PDF)](https://www.ezcater.com/wp-content/uploads/2024/05/ezCater-Public-API-2024-v5.pdf)
- **Conflict / possible update:** dev.family (2026) says orders can be accepted or rejected through the API, the Menu API pushes menus to ezCater, the delivery API writes courier details, events, location, and photos, drivers can be requested, and payouts and reviews are not exposed. — [dev.family](https://dev.family/foodtech/integrations/ezcater) (third party; not verified against current ezCater docs)
- The **Delivery API** syncs bi-directionally: it receives order data and sends tracking and status updates. It requires an eligibility review (apipartnerships@ezcater.com) and a project kickoff. — [2026 Getting Started Guide](https://1703639.fs1.hubspotusercontent-na1.net/hubfs/1703639/Solutions%20enablement/2026%20Getting%20Started%20Guide.pdf)

**Buyer-side integrations**
- SAP Concur (receipts and roster sync) and PunchOut to Coupa, Ariba, and Jaggaer. — [ezCater Help Center](https://help.ezcater.io/en/articles/16866695-sap-concur-enterprise-how-it-works); [ezCater Food Spend Management](https://www.ezcater.com/company/corporate-solutions/food-spend-management/)

### Inferences
- **The most concrete integration opportunity for OrderStack:** become a native ezCater order-ingestion endpoint by subscribing to Order Accepted/Cancelled webhooks, map ezCater menu IDs to OrderStack POS items, and schedule kitchen fire from the **pickup time** rather than the event time (the Olo doc admits that flaw). Optionally push driver status via the Delivery API so caterers avoid the $2.25 tracking fee. This would replace Deliverect or Olo middleware for restaurants on OrderStack POS. It assumes ezCater approves API access, and the Delivery API has an eligibility gate.
- Restaurants never get marketplace customer identity through integrations, so a POS-native product can't build a CRM from ezCater Marketplace orders. Customer ownership comes only from direct channels (including ezCater Online Ordering's export).
- Menu sync (Menu API, Checkmate, Stream) is where a POS-as-source-of-truth design adds value, given the 2-day manual menu-change lag.

### Gaps
- **Square, Revel, Clover, SpotOn: no ezCater integration found** (direct or listed middleware).
- No accounting integration on the caterer side (QuickBooks, Xero) was found. Payout reports are downloadable from the Financials tab. — [2026 Getting Started Guide](https://1703639.fs1.hubspotusercontent-na1.net/hubfs/1703639/Solutions%20enablement/2026%20Getting%20Started%20Guide.pdf)
- There is no Expensify integration for buyers (see section 2).
- Current official API reference beyond the 2024 PDF and the api.ezcater.io Olo page was not reviewed. Whether accept/reject via API is now supported is unresolved.

---

## 6. Customer sentiment: caterers vs buyers

### Takeaway
**Buyers like ezCater**: Trustpilot 4.4/5 on about 20K reviews, G2 4.3/5 on 117. They praise easy ordering, filters, reorder, group ordering, and support. Their complaints are late or incomplete deliveries and last-minute restaurant cancellations.

**Caterers are split.** For many it is real incremental revenue ($5K+/week at some locations) from corporate and pharma buyers they can't reach otherwise. But many resent:
- ~18% effective fees and price parity (no markup)
- ezCater-controlled menus
- refund deductions without a fair dispute process
- ranking penalties for rejections, and pay-to-rank programs
- clustered morning pickup times
- the new GPS-tracking fee
- very uneven order volume by market

### Cited Findings
**Buyers (largely independent, though review platforms have biases)**
- Trustpilot: 4.4/5 across 19,983 reviews, "Excellent." 83% are 5-star and 4% are 1-star, with 503 reviews in the last 12 months.
- Trustpilot flags: "This company hasn't invited customers recently, so reviews may not be representative." ezCater replies to 100% of negative reviews, possibly with AI assistance.
- Trustpilot's AI summary: ordering is simple and food fresh and on time, but complaints include late drivers, poor setup, ignored instructions, and missing items.
- Source: [Trustpilot](https://www.trustpilot.com/review/www.ezcater.com)
- Representative negative buyer quotes:
  - "they cancelled our order last minute on the day of the event after confirming the day before… the best they can do is a $25 discount" (Nov 24, 2026)
  - "restaurant blamed EZ Cater for not being able to see the order… Neither took responsibility" (Nov 18, 2026)
  - Source: [Trustpilot](https://www.trustpilot.com/review/www.ezcater.com)
- G2: 4.3/5 on 117 reviews (72% 5-star). Highlights: straightforward ordering, broad selection, responsive support, filters, and shareable group orders. Cons: limited availability in some locations, fees varying by restaurant, late deliveries, missing items. — [G2](https://www.g2.com/products/ezcater/reviews)
- One G2 reviewer (Chief of Staff, Jul 21 2026) wants "more consistent menu updates from restaurants, as occasionally an item isn't available after an order is started," and says "delivery fees and service charges can vary significantly between restaurants, making it harder to compare the true total cost." — [G2](https://www.g2.com/products/ezcater/reviews)
- An enterprise G2 reviewer (Feb 2026): ezCater "is still beholden to the last-mile logistics of its restaurant partners." — [G2](https://www.g2.com/products/ezcater/reviews)
- Capterra: 5.0 on only 3 reviews, which is too thin to rely on. An office-admin reviewer noted "Some caterers frustrated with commission. Some drivers frustrated when tips don't transfer… third party to third party game of telephone" (May 9, 2024). — [Capterra](https://www.capterra.com/p/228537/httpswwwezcatercom/)
- BBB: **not accredited**, with 18 complaints in 3 years and 5 in the last 12 months. — [BBB](https://www.bbb.org/us/ma/boston/profile/caterer/ezcater-inc-0021-185242/complaints?page=1)
  - A buyer complaint (Feb 2026) concerned portion sizes: trays listed as serving 10–12 "did not serve even half of our group of 25," and the buyer said ezCater offered 10%.
  - A **restaurant complaint**: "the order was $675 and we received $0 for it. They said its because we were marketing our restaurant." ezCater replied (Mar 5, 2026) that it "may be related to the Sponsored Listings program or the marketing settings."
  - Source: [BBB](https://www.bbb.org/us/ma/boston/profile/caterer/ezcater-inc-0021-185242/complaints?page=1)

**Caterers (Reddit, independent but anecdotal; dates flagged)**
- Positive, conversion-oriented (Apr 2024): "Most of our EZ orders are from people/companies that would not otherwise order from us… even with their fees, we are still making money… We have had reasonable success converting those EZCater guests to direct guests by placing collateral in the bags." — [r/restaurantowners](https://www.reddit.com/r/restaurantowners/comments/1btyj1n/the_monopolistic_evil_that_crushes_restaurant/)
- Market-dependent volume (Nov 2025): stores in Denver and "oil country" got "3-10 orders a day," and one GM "easily added 5k+ a week," while smaller-market GMs "would very rarely receive orders" and some "ended up turning it off." — [r/restaurateur](https://www.reddit.com/r/restaurateur/comments/1p6mntb/ezcater_strategy/)
- Low volume (Nov 2025): "on the site for over the year and I think i've only received 2 orders." — [r/restaurateur](https://www.reddit.com/r/restaurateur/comments/1p6mntb/ezcater_strategy/)
- Pay-to-rank (Nov 2025): "paid an additional 15% to EZ Cater to get into the top 20 listings… Orders went from 1-2 per month to 1-2 per week." — [r/restaurateur](https://www.reddit.com/r/restaurateur/comments/1p6mntb/ezcater_strategy/)
- Hostile but high-volume (Nov 2025): "worst vendor/partner in over twenty years… averaging $5k/week at one location… They give us ZERO benefit and take 18%… I wouldn't mind them as much if we could raise our prices… with a 4.99-5.00 rating, along with Rockstar Rating… still not at the top… now they're starting to charge an EXTRA fee… if your drivers don't download their app and use it for gps tracking." — [r/restaurateur](https://www.reddit.com/r/restaurateur/comments/1p6mntb/ezcater_strategy/)
- Pickup clustering (Apr 2026): "We do about $5-$7K a week… All our orders are due at once, in the morning… we have to have 3-4 $1000+ orders ready at once… it's literally like 3-4 minutes [between pickups]… it prevents us from taking on more orders." — [r/restaurantowners](https://www.reddit.com/r/restaurantowners/comments/1scu5i9/ez_cater_question/)
- Parity (Apr 2026): "You can't charge more. They take 15%. I passed." Another: "They don't let you mark anything up. Bunch of doctors offices and pharma reps use them so we don't get the orders without them. Really feel like it should be a flat fee." — [r/restaurantowners](https://www.reddit.com/r/restaurantowners/comments/1scu5i9/ez_cater_question/)
- A detailed critique (Jan 2024):
  - "only third-party marketplace that requires price matching"
  - menu updates by ticket, and caterers "eat the costs" of ezCater's transcription errors
  - "no disputes process for fraudulent refunds"
  - ezCater "will violate your delivery boundaries by 5+ miles"
  - "no-notice cancellations… no compensation"
  - pharma reps "almost never tip"
  - "We stopped accepting EZCater orders… Both our profit margin and overall profit increased… Build and market your own catering site."
  - Source: [r/restaurantowners](https://www.reddit.com/r/restaurantowners/comments/1997j90/ezcater_pros_and_cons/). Flag: early 2024. ezCater now documents a deduction dispute flow, per 2026 third-party guides. — [FlashCater](https://www.flashcater.com/blog/how-ezcater-works-for-restaurants)
- Ad-keyword complaint (Apr 2024): "they take +/- 18%… apparently buy MORE ADS with your key words so your direct customers will NEVER find you." — [r/restaurantowners](https://www.reddit.com/r/restaurantowners/comments/1btyj1n/the_monopolistic_evil_that_crushes_restaurant/) (unverified allegation)

### Inferences
- The two sides' sentiment mirrors each other. The reliability guarantees buyers love (penalties, reconfirm robocalls, tracking fees, refunds deducted from caterers) are what caterers hate.
- Caterers stay because of corporate demand access, not the software. There is no evidence of caterers praising ezCater's tooling itself.
- I found no r/KitchenConfidential threads with substantive ezCater content. The caterer signal is concentrated in r/restaurantowners and r/restaurateur.

### Gaps
- There are no recent large-sample caterer satisfaction surveys (independent or vendor) and no caterer-side NPS.
- Capterra and G2 are dominated by buyer reviews. I found no review-site corpus of caterers rating the Partner Portal as software.
- I didn't find ezCater's annual catering report or survey for 2025–2026. The only survey data captured is the uncited delivery-tracking stats in the 2026 partner guide.

---

## 7. Differentiators, strengths, weaknesses, how it differs from back-office catering software, and where a POS-native product can integrate or compete

### Takeaway
ezCater is a **demand marketplace plus a reliability-enforcement layer** for corporate food. It is not a catering back-office system. Its moat is buyer-side: 140K restaurants, corporate finance tooling (Concur, PunchOut, consolidated invoicing, policies), 24/7 support, and soon Uber for Business distribution.

Its weaknesses are on the caterer side: high fees with price parity, no menu control, pay-to-rank, refund deductions, volume uneven by market, and POS integration only through middleware without customer identity.

A POS-native catering product should **integrate with ezCater as a channel** (ingest accepted orders, sync menus, push delivery tracking) while **competing on the direct channel**, where ezCater Online Ordering charges about 10% of food.

### Cited Findings
**Strengths (supported)**
- Scale and demand: 140,000+ restaurants, $2.5B+ TTM gross bookings growing high teens, AOV above $400, profitable. — [Uber/ezCater press release](https://www.ezcater.com/company/press-release/uber-to-acquire-ezcater-as-it-brings-catering-to-uber-eats/)
- Corporate buyer stickiness: invoicing, policies, Concur, and PunchOut. — [ezCater Food Spend Management](https://www.ezcater.com/company/corporate-solutions/food-spend-management/); [ezCater Help Center: Concur](https://help.ezcater.io/en/articles/16866695-sap-concur-enterprise-how-it-works)
- Buyer satisfaction: Trustpilot 4.4 on about 20K reviews. — [Trustpilot](https://www.trustpilot.com/review/www.ezcater.com)
- Caterers acknowledge access to buyers they otherwise can't reach ("Bunch of doctors offices and pharma reps use them so we don't get the orders without them"). — [Reddit](https://www.reddit.com/r/restaurantowners/comments/1scu5i9/ez_cater_question/)
- Built-in delivery fulfillment (Dispatch) and driver GPS tools. — [2026 Getting Started Guide](https://1703639.fs1.hubspotusercontent-na1.net/hubfs/1703639/Solutions%20enablement/2026%20Getting%20Started%20Guide.pdf)

**Weaknesses (supported)**
- Fees and parity. — [2026 Getting Started Guide](https://1703639.fs1.hubspotusercontent-na1.net/hubfs/1703639/Solutions%20enablement/2026%20Getting%20Started%20Guide.pdf); [FlashCater](https://www.flashcater.com/blog/how-ezcater-works-for-restaurants)
- ezCater controls the menu, with a roughly 2-day lag. — [FlashCater](https://www.flashcater.com/blog/how-ezcater-works-for-restaurants)
- No direct Toast integration, and POS hand-off only after acceptance via middleware. — [dev.family](https://dev.family/foodtech/integrations/ezcater); [ezCater API docs](https://api.ezcater.io/olo-rails-integration)
- No customer identity on marketplace orders. — [ezCater API docs](https://api.ezcater.io/olo-rails-integration)
- Integration timing uses event time rather than pickup time. — [ezCater API docs](https://api.ezcater.io/olo-rails-integration)
- Pickup clustering. — [Reddit](https://www.reddit.com/r/restaurantowners/comments/1scu5i9/ez_cater_question/)
- Volume is market-dependent. — [Reddit](https://www.reddit.com/r/restaurateur/comments/1p6mntb/ezcater_strategy/)
- Caterer distrust of refund and marketing deductions. — [BBB](https://www.bbb.org/us/ma/boston/profile/caterer/ezcater-inc-0021-185242/complaints?page=1); [Reddit](https://www.reddit.com/r/restaurantowners/comments/1997j90/ezcater_pros_and_cons/)
- Leadership churn (3 CEOs in 2023–2025) and a pending change of control to Uber. — [Boston Globe](https://www.bostonglobe.com/2026/10/06/business/ezcater-acquired-uber-eats/); [Uber IR](https://investor.uber.com/news-events/news/press-release-details/2026/Uber-to-Acquire-ezCater-as-it-Brings-Catering-to-Uber-Eats/default.aspx)
- Restaurant-industry worry that Uber will apply Uber Eats-style economics (Uber Eats charges 20–30% on delivery in most US markets, per Orderitto). — [Food World News](https://www.foodworldnews.com/articles/81611/20261009/ubers-23-billion-ezcater-deal-puts-catering-fees-focus-restaurants-already-paying-higher.htm); [Orderitto](https://orderitto.com/blog/how-much-does-ezcater-charge-restaurants) (speculative; no fee changes announced)

**Back-office reference point**
- MonkeyMedia, the back-office product ezCater owned until 2025, describes its scope as online ordering, order management systems, sales and lead management, back-of-house operations, delivery management, payments, and finances for restaurant chains. — [Valsoft](https://www.valsoftcorp.com/news/valsoft-corporation-expands-into-restaurant-technology-with-the-acquisition-of-monkeysoft)
- ezCater's 2026 Partner Portal scope is centered on accepting, reconfirming, delivering, and staying compliant with ezCater's metrics. — [2026 Getting Started Guide](https://1703639.fs1.hubspotusercontent-na1.net/hubfs/1703639/Solutions%20enablement/2026%20Getting%20Started%20Guide.pdf)

### Inferences
**How ezCater differs from a back-office catering management system**
- ezCater owns the *customer* (corporate buyer, payment, invoice, support) and treats the restaurant as a fulfillment node scored on SLAs.
- A back-office system (like Monkey, or what OrderStack Catering would be) owns the *caterer's operations across all channels*: direct, phone, email, ezCater, and others. That includes quotes and proposals, BEOs, deposits and invoices on terms, prep and production sheets, labels, staffing, delivery routing, CRM, and P&L.
- Partner Portal only covers ezCater-originated orders, plus Online Ordering orders, which still use ezCater checkout.
- Olo-integrated "direct entry" orders don't flow through the API at all — [ezCater API docs](https://api.ezcater.io/olo-rails-integration).

**Where OrderStack Catering can integrate**
1. ezCater order ingestion into the OrderStack POS and KDS, firing at the pickup time minus prep time.
2. Menu sync from POS to ezCater (Menu API or partnership).
3. Driver tracking push via the Delivery API to protect caterers' tracking metric and avoid the $2.25 fee.
4. Unified catering calendar and capacity, so ezCater's capacity limits and closures reflect real kitchen load across all channels. This also reduces the morning-pickup collision caterers complain about.
5. Reconciliation of ezCater payouts (commission, payment fee, Dispatch, rewards, sponsored-listing deductions) into the restaurant's P&L. Payout breakdowns exist in the portal, but no accounting integration was found.

**Where OrderStack Catering can compete**
1. Direct catering ordering at a flat SaaS fee versus ezCater Online Ordering's 7% + 2.99%, with full customer ownership.
2. Corporate-buyer features that remove the reason buyers insist on ezCater: invoices on net terms, PO and cost-center fields, receipts formatted for expense tools, and group-order links without forced account creation.
3. Tooling for converting marketplace customers to direct ones (in-bag QR codes, reorder links) — mindful of ezCater's price-parity clause.
4. Positioning as a neutral, restaurant-aligned alternative as ezCater moves into Uber.

**Risks for a new entrant**
- Buyer-side network effects and Uber for Business distribution are hard to replicate. A caterer-side tool that tries to replace ezCater demand outright is unlikely to win, so integration-first is the safer position.
- API access may require ezCater partnership approval (the Delivery API has an eligibility gate), and that could change under Uber ownership.

### Gaps
- No primary-source confirmation of what the Partner Portal *lacks* (BEOs, deposits, production). The "not a back office" conclusion is inferred from documented scope.
- No information on Uber's post-close product roadmap for ezCater's restaurant tools or API.
- No market-share data comparing ezCater to corporate-catering rivals (Fooda, ZeroCater, Forkable, Sharebite, CaterCow, Grubhub/Uber for Business catering). This is outside scope but relevant for the report writer.
