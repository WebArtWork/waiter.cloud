# Waiter Cloud: CRM business logic (source of truth)

This file is the single source of truth for the Waiter Cloud CRM: which pages exist, what each page
contains, which roles see what, and which pages are live (connected to Firestore) or demo only.
Feature IDs (F-01, P-01, L-01 and so on) refer to [docs/roadmap.md](docs/roadmap.md).

Status: Milestone 1, every CRM page live (15 December 2026); PRRO, Monobank and Telegram wait on
it.webart.work. See `docs/implementation-log.md` for what is built.

## Rules for humans and AI agents

1. Read this file before reading page code when a task touches roles, permissions, pages or "who can
   see or do X".
2. When business logic changes, edit this file first, then the code (routes, `role.ts`, guards,
   component gating, `firestore.rules`).
3. Any change to who can see or do something updates the page inventory below in the same change.
4. Pure visual, copy or refactor changes do not need an update here.

## Product shape

- Mobile first. Every CRM page is designed for a phone held in one hand first, then scales up to
  a tablet at the counter and a desktop in the back office. Phone: bottom navigation with up to four
  role-specific items plus "More". Tablet and desktop: sidebar.
- Live and demo, same pages. Like Hotel Upwork, every CRM route has two components:
  - `<page>.component.ts`: the demo, static seed data, prerendered, safe to show to any business.
  - `<page>-live.component.ts`: the real page, reading and writing Firestore.
  The route loads the live component only for a live session (`isLiveSession()`: a business chosen
  after Google sign in, kept in `localStorage` as `waiter_live`), otherwise the demo. A page is live
  only after its path is added to `LIVE_PAGES` in `src/app/shared/role.ts`; until then a real account
  is redirected to the first live page with `?soon=<page>`. Live pages today: every CRM page
  (`dashboard`, `pos`, `orders`, `shift`, `receipts`, `menu`, `stock`, `staff`, `finance`,
  `reports`, `guests`, `channels`, `settings`), plus `profile`, `login` and `onboarding`, which
  work in both modes. A live session opens on the role's home page.
- Plan in the demo. `/demo` also picks a plan (`waiter_demo_plan`). A page outside the plan
  redirects to the role's home with `?locked=<page>`. Live businesses have no plan limits yet.
- Demo entry. `/demo` lets a visitor pick a role (owner, manager, cashier, kitchen, accountant)
  and walk through the whole CRM with a seeded coffee shop. The demo role is stored in
  `localStorage` (`waiter_demo_role`); nothing is written to Firestore.
- Marketing site stays as is. `/` is public and prerendered with its own header and footer; the
  CRM, demo and guest pages hide them and bring their own layout. Firebase is loaded only on CRM and
  guest pages.

## Roles

Defined in `src/app/shared/role.ts`, with action rights (discount, refund, menu editing, stop list,
stock, staff, money, legal setup, devices) in its `can()` table. One business can have many members; one person
can be a member of several businesses.

| Role key     | Label (UI)                     | Notes                                                                    |
| ------------ | ------------------------------ | ------------------------------------------------------------------------ |
| `owner`      | Owner                          | Everything, including legal profile, fiscal keys, billing, deleting staff |
| `manager`    | Manager                        | Daily operations, menu, stock, staff schedule; no legal or billing setup |
| `cashier`    | Cashier / barista              | Till, orders, own shift, stocktaking counts; no reports or money totals  |
| `kitchen`    | Kitchen / bar screen           | Order screen only, for a shared tablet at the bar or kitchen             |
| `accountant` | Accountant                     | Read-only reports, tax ledger, exports, receipts; no till                |

### Home screen per role

| Role         | Home         |
| ------------ | ------------ |
| `owner`      | `dashboard`  |
| `manager`    | `dashboard`  |
| `cashier`    | `pos`        |
| `kitchen`    | `orders`     |
| `accountant` | `reports`    |

### Phone bottom navigation per role (rest goes to "More")

| Role         | Bottom navigation                          |
| ------------ | ------------------------------------------ |
| `owner`      | Dashboard, Till, Orders, Reports           |
| `manager`    | Dashboard, Till, Orders, Stock             |
| `cashier`    | Till, Orders, Shift, Receipts              |
| `kitchen`    | Orders                                     |
| `accountant` | Reports, Receipts, Finance                 |

## Page inventory (Milestone 1)

Legend: O owner, M manager, C cashier, K kitchen, A accountant. "Live" says whether a real account
sees the page backed by Firestore. Every page has a demo version.

| Path          | Page                 | Contents                                                                                                                                                       | Roadmap IDs                         | Roles     | Live |
| ------------- | -------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------- | --------- | ---- |
| `/login`      | Sign in              | Google sign in, link to demo                                                                                                                                   | F-01                                | public    | yes  |
| `/demo`       | Demo                 | Pick a role and enter the seeded coffee shop                                                                                                                   | B-05                                | public    | n/a  |
| `/onboarding` | Setup wizard         | Business and legal profile, first location, menu import, printer, PRRO, first sale                                                                             | F-02, F-03, B-02, B-03              | O         | yes: creates the business, owner, subdomain and first location |
| `/dashboard`  | Dashboard            | Today: revenue, receipts, average check, top sellers, shift status, low stock, open orders                                                                     | R-01                                | O M       | yes: today from receipts, open shift, open orders, low stock |
| `/pos`        | Till                 | Menu grid, modifiers, cart, discounts, guest and loyalty lookup, promo code, payment (cash with change, card, split), receipt                                   | P-01, P-02, P-03, P-07, C-02..C-05  | O M C     | yes: orders, receipts, stock write-off, loyalty, promo codes; needs an open shift |
| `/orders`     | Orders (KDS)         | Queue of counter, QR and pickup orders by status: new, preparing, ready, done; timers; ticket printing                                                          | P-08, G-03, G-05                    | O M C K   | yes: live board, guest orders paid at the till |
| `/shift`      | Shift and cash       | Open and close the shift, opening float, cash in and out, cash count, X-report, Z-report                                                                       | P-09, L-02                          | O M C     | yes: open, cash in and out, close with count, X and Z report (not fiscal) |
| `/receipts`   | Receipts             | All fiscal receipts with search, reprint, send by SMS or email, refunds and voids with reasons                                                                 | P-04, P-05, P-06, L-01, L-04, L-05  | O M C A   | yes: by day, reprint, refund with reason (O M) |
| `/menu`       | Menu                 | Categories, items, photos, variants, modifiers, prices, tax settings, stop list, recipe (tech card) per item                                                   | M-01..M-05                          | O M (C: stop list only) | yes: categories, items, prices, stop list, recipes |
| `/stock`      | Stock                | Tabs: ingredients and levels, supplies from suppliers, write-offs, stocktaking, low stock, food cost and margin                                                | I-01..I-07                          | O M (C: counts only) | yes: ingredients, deliveries, write-offs, counts, supplier orders |
| `/staff`      | Staff                | Team and roles, invitations, schedule, time clock, payroll, tips split                                                                                         | F-04, S-01, S-02, S-03              | O M (C: own shifts) | yes: team, roles, invites |
| `/finance`    | Money                | Expenses, money accounts (cash, bank, terminal) and balances, monthly profit and loss                                                                          | R-03, R-04                          | O M A     | yes: expenses, accounts, P&L from receipts |
| `/reports`    | Reports              | Sales by period, hour, item, category, employee, payment, channel; legal tab: FOP income ledger, single tax totals, cash book, accountant export; Excel and PDF | R-02, R-05, R-06, L-06..L-09        | O M A     | yes: sales, items, income ledger, CSV |
| `/guests`     | Guests and loyalty   | Guest base, visits and spend, stamp card, cashback, promo codes, gift cards                                                                                    | C-01..C-05                          | O M       | yes: guest base, promo codes, reviews (no gift cards yet) |
| `/channels`   | Guest channels       | QR menu and table QR codes, website and domain, online ordering and pickup, online payments, reviews                                                           | G-01..G-06                          | O M       | yes: QR menu, table and pickup ordering, tables (payment and Telegram wait on the API) |
| `/settings`   | Settings             | Business and legal profile, locations, taxes, PRRO and KEP keys, card terminal, printers, receipt layout, plan and billing, legal texts, audit log              | F-02, F-03, F-05, L-03, L-10, P-03, P-04, B-01, B-04 | O (M: printers, receipt layout) | yes: name, legal details |
| `/profile`    | Profile              | Own name, PIN for the till, businesses I belong to, sign out                                                                                                   | F-01, F-04                          | everyone  | yes  |

### Guest pages (no CRM shell)

| Path                       | Page             | Contents                                                          | Roadmap IDs        |
| -------------------------- | ---------------- | ----------------------------------------------------------------- | ------------------ |
| `/m`                       | QR menu          | Menu, languages, stop list, order ahead for pickup, pay online     | G-01, G-03, G-04   |
| `/m?t=4`                   | Table order      | Same menu, the order goes to table 4                              | G-05               |
| `/m/review`                | Review           | Rating after an order, happy guests go to Google Maps             | G-06               |

GitHub Pages only serves static files, so guest pages take query parameters instead of path
segments: `s=<subdomain>` or `b=<businessId>` picks the business, `t=<table>` the table. On
`<subdomain>.waiter.cloud` the app opens `/m?s=<subdomain>` by itself. Without a business the page
shows the demo coffee shop. A live business shows its real menu. Guests can send orders on the
channels the business switched on in `/channels` (table, pickup); the order arrives unpaid on the
order board and the guest pays at the counter (the till opens it with `/pos?order=<id>`). Online
payment waits on Monobank through it.webart.work. `/m/review?s=<subdomain>` saves the review to
the business.

Guests use anonymous Firebase auth, so an order belongs to them without sign up; a guest who later
signs in with Google keeps the same account.

## Data model (Firestore)

```text
users/{uid}                                     profile, PIN hash, last business
businesses/{businessId}                         name, subdomain, legal profile, ownerUid, plan
businesses/{businessId}/members/{uid}           uid, role, name, email, businessName
businesses/{businessId}/invites/{email}         role, businessName; becomes a member on sign in
subdomains/{subdomain}                          businessId, name; public, claimed once
businesses/{businessId}/locations/{id}          address, hours, tables; public
businesses/{businessId}/menuCategories/{id}     public
businesses/{businessId}/menuItems/{id}          variants, modifiers, tax, recipe; public
businesses/{businessId}/public/site             name, subdomain, tables, channels {menu, table, pickup}; public
businesses/{businessId}/counters/{day}          { next }: order number of the day, +1 per order
businesses/{businessId}/ingredients/{id}        name, unit, level, minimum, cost per unit, supplier
businesses/{businessId}/supplies/{id}           delivery: ingredient, amount, cost (also an expense)
businesses/{businessId}/writeOffs/{id}          ingredient, amount, cost, reason
businesses/{businessId}/stocktakes/{id}         lines: expected and counted per ingredient
businesses/{businessId}/orders/{id}             number, channel, table, pickupIn, guestName, status,
                                                lines, total, paid, receiptId, source, createdBy, day
businesses/{businessId}/shifts/{id}             status, float, moves[], counted, expected, totals
businesses/{businessId}/receipts/{id}           number, orderId, shiftId, method, cash, card, lines,
                                                discount, total, cost, guestId, promo, refund,
                                                fiscal (null until PRRO; API only)
businesses/{businessId}/guests/{id}             name, phone, visits, spent, stamps, points
businesses/{businessId}/promoCodes/{CODE}       percent or amount, until, limit, used, active
businesses/{businessId}/reviews/{id}            rating, text; written by guests
businesses/{businessId}/giftCards/{id}          not built yet
businesses/{businessId}/expenses/{id}           day, category, note, amount
businesses/{businessId}/accounts/{id}           name, kind, balance (entered by hand)
businesses/{businessId}/schedule/{id}
businesses/{businessId}/timeClock/{id}
businesses/{businessId}/audit/{id}              append only
```

`firestore.rules` opens every collection above with role checks (see the comments in the file):

- Till and money flow. Owner, manager and cashier write orders, receipts and shifts. A sale is one
  batch: order, receipt, ingredient levels (`increment` by recipe), guest loyalty and promo code use.
  Batches are not awaited, so the till works offline on the persistent cache. Receipts are created
  with `refunded: false` and `fiscal: null`; only owners and managers refund, and only the refund
  fields change. A closed shift cannot change.
- Bar screen. `kitchen` reads orders and changes only `status`.
- Guests. Anyone signed in (anonymous included) may create an order with a fixed set of fields,
  unpaid and new, only on a channel switched on in `public/site`, and may read only their own order.
  Prices are not checked against the menu in the rules: a guest order is unpaid until staff take the
  payment at the till, which shows the total. Guests also bump the day counter by exactly one and
  create reviews.
- Stock. Owners and managers edit ingredients, deliveries and write-offs; cashiers may change only
  `level` and `countedAt` (sales and counts).
- Money. Owner, manager and accountant read expenses and accounts; owners and managers write.
- Accountant reads receipts and shifts, never writes.

Reports and P&L read receipts by `day` range, so no composite index is needed. P&L: revenue and food
cost from receipts (refunded ones left out), payroll from `Salaries` expenses, other expenses are all
categories except `Salaries` and `Supplies` (stock bought becomes food cost when it is sold).
Order numbers come from a transaction on `counters/{day}`; offline the till uses a clock-based number
in the 900s.

A person finds their businesses with a collection group query on `members` by `uid`, and their
invites on `invites` by email (single field indexes in `firestore.indexes.json`). Owners invite
any role except owner; managers invite and manage cashiers and the bar screen. Deploy rules and
indexes with `npm run rules`.

## Decisions from the API discussion (13 December 2026)

1. Firebase Admin on the API: not needed now, maybe later. The API is it.webart.work
   (`~/work/frameworks/api/it.webart.work`). Until it writes to Firestore, every write comes from the
   browser and is guarded by `firestore.rules`.
2. Fiscal receipts (PRRO) in Milestone 1: review and print only. Receipts are shown and printed
   with all the fields a fiscal receipt needs, but nothing is registered with the State Tax Service
   yet. Each receipt is marked "Not fiscalized" until PRRO is connected.
3. Work Firebase cannot do (scheduled jobs, webhooks, secrets) goes to it.webart.work later.
   Not built now; see "Server work for it.webart.work" below.
4. Online payments: Monobank first. it.webart.work already has:
   - `POST /api/pay/create` with `{ amount, currency, company, provider: 'monobank', metadata }`:
     creates a Monobank invoice and returns `checkoutUrl` (amounts in whole hryvnias, the API
     converts to kopecks).
   - `POST /api/pay/status` with `{ _id }`: refreshes the invoice status from Monobank.
   - `POST /api/pay/webhook/monobank`: webhook with signature check against Monobank's public key.
   - It uses one merchant token from the API config, so payments go to the platform's Monobank
     merchant. Paying out to each business's own Monobank account needs a per-business token (open).
5. Notifications: Telegram first. it.webart.work has `POST /api/telegram/contact` with
   `{ slug, id?, message }`: sends to the Telegram channel of the company with that slug, or to a
   chat id. Waiter Cloud will use it for order alerts and the owner's daily summary.
6. Platforms: web only for now, mobile first. Android, iOS and Electron come later (printing and
   card terminals will need them).
7. Plans: same approach as Hotel Upwork (`src/app/shared/plan.ts`): a business-level plan opens
   pages, independent of the role. Prices are placeholders until decided.
8. Business sites: hosting is GitHub Pages, and both `waiter.cloud` and `*.waiter.cloud` point to
   it. A business site is a subdomain: the app reads the host name, looks up `subdomains/{name}` in
   Firestore (unique, public, written in the same batch as the business) and shows its QR menu.

## Server API for it.webart.work (proposal, not agreed)

Nothing below is built on the server, and the app does not call it: `INTEGRATIONS` in
`src/app/feature/integrations/integrations.ts` keeps every flag off, and `IntegrationsService` has
the client calls ready. Every item needs the user's agreement before work starts on
it.webart.work.

Shared for every call: `POST`, JSON body, header `Authorization: Bearer <Firebase ID token>`. The
server verifies the token (Google public keys or Firebase Admin), reads
`businesses/{businessId}/members/{uid}` for the role, and answers `401` or `403` otherwise. Writing
`fiscal` on receipts and `paid` on orders from the server needs Firebase Admin with a service
account (decision 1 said "maybe later"; these features are the "later").

| Endpoint | Body | Answer | Who may call | What the server does |
| --- | --- | --- | --- | --- |
| `/api/waiter/fiscal/shift` | `{ businessId, shiftId, action: 'open' \| 'close' }` | `{ status: 'done' \| 'error', zReportUrl?, error? }` | owner, manager, cashier | Opens the PRRO shift, or closes it with a Z report; writes `fiscal` on the shift |
| `/api/waiter/fiscal/receipt` | `{ businessId, receiptId }` | `{ status, fiscalNumber?, url?, error? }` | owner, manager, cashier | Reads the receipt, signs with the business KEP, registers it with the tax service, writes `receipts/{id}.fiscal` |
| `/api/waiter/fiscal/refund` | `{ businessId, receiptId }` | same as above | owner, manager | Fiscal refund receipt for a refunded sale |
| `/api/waiter/fiscal/keys` | multipart: KEP file, password, PRRO number | `{ ok }` | owner | Stores the key encrypted on the server; the browser never keeps it |
| `/api/waiter/pay/create` | `{ businessId, orderId, returnUrl }` | `{ invoiceId, checkoutUrl }` | the guest who created the order | Reads the order total from Firestore (never trusts the browser amount), creates a Monobank invoice with the business's own token, `metadata: { businessId, orderId }` |
| `/api/waiter/pay/status` | `{ businessId, orderId }` | `{ status: 'created' \| 'processing' \| 'success' \| 'failure' \| 'expired' }` | guest or staff | Refreshes the invoice; on success sets `orders/{id}.paid = true` and `payment` |
| `/api/pay/webhook/monobank` (exists) | Monobank | | Monobank | Same as status, pushed by Monobank; needs per-business keys for the signature check |
| `/api/waiter/alerts/order` | `{ businessId, orderId }` | `{ sent }` | the guest who created the order | Sends "New order № N, table 4, 3 items, 245 ₴" to the business's Telegram chat |
| scheduled | | | server | Owner's daily summary and low stock list at closing; Z report reminder before the legal deadline |

Open points for the user:

1. PRRO: our own PRRO through the tax service API, or a third-party PRRO provider? This changes
   the fiscal payloads.
2. Monobank per business: each business pastes its own Monobank acquiring token in Settings (stored
   only on the server), or payments go through the platform merchant first?
3. Telegram: one bot for Waiter Cloud, and each business links its chat by a code, or the existing
   `/api/telegram/contact` with a company slug per business?
4. Firebase Admin service account on it.webart.work: needed for every write above.

Other server work for later:

| Need | Why Firebase alone is not enough | Roadmap IDs |
| --- | --- | --- |
| Digital receipts by SMS or email | Provider secrets | P-05 |
| Subscription billing for Waiter Cloud | Recurring charges (the API already has platform subscriptions) | B-01 |

## Open questions

- Plan prices on the pricing and demo pages are placeholders.
- Demo seed data is in English (a fictional coffee shop, "Bean There"); a real business's own data
  is never translated.
- Paying a business directly needs its own Monobank token; until then online payment is demo only
  and guest orders are paid at the counter.
- Loyalty rules are fixed in code for now (`sales.model.ts`): every visit is a stamp, the 6th visit
  gets the cheapest item free, 3% back as points, 1 point = 1 ₴. Not configurable per business yet.
- The live till has no sizes or add-ons yet: live menu items have one price. Gift cards are not
  built. Refunds do not return ingredients to stock.
- The income ledger leaves refunded receipts out on their sale day, not on the refund day.
- Money accounts are balances entered by hand; they do not move with sales yet.
- Table QR codes are drawn as icons with links; real QR images need a small library (for example
  `qrcode`) or the API. Not added yet.
- New businesses are created on the `pro` plan, and owners can write their own `plan` field. Plans
  need billing (B-01) before the rules lock this down.
- Placeholders, `aria-label` texts and route titles are English only; the translate directive
  covers visible text.
- The demo ESV amount on the reports page is a sample figure, not the current legal minimum.
