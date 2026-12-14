# Waiter Cloud: CRM business logic (source of truth)

This file is the single source of truth for the Waiter Cloud CRM: which pages exist, what each page
contains, which roles see what, and which pages are live (connected to Firestore) or demo only.
Feature IDs (F-01, P-01, L-01 and so on) refer to [docs/roadmap.md](docs/roadmap.md).

Status: Milestone 1 first pass (14 December 2026). See `docs/implementation-log.md` for what is built.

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
  is redirected to the first live page with `?soon=<page>`. Live pages today: `menu`, `staff`,
  `settings`, plus `profile`, `login` and `onboarding`, which work in both modes.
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
| `/login`      | Sign in              | Google sign in, link to demo, language and theme                                                                                                               | F-01                                | public    | yes  |
| `/demo`       | Demo                 | Pick a role and enter the seeded coffee shop                                                                                                                   | B-05                                | public    | n/a  |
| `/onboarding` | Setup wizard         | Business and legal profile, first location, menu import, printer, PRRO, first sale                                                                             | F-02, F-03, B-02, B-03              | O         | yes: creates the business, owner, subdomain and first location |
| `/dashboard`  | Dashboard            | Today: revenue, receipts, average check, top sellers, shift status, low stock, open orders                                                                     | R-01                                | O M       | no   |
| `/pos`        | Till                 | Menu grid, modifiers, cart, discounts, guest and loyalty lookup, promo code, payment (cash with change, card, split), receipt                                   | P-01, P-02, P-03, P-07, C-02..C-05  | O M C     | no   |
| `/orders`     | Orders (KDS)         | Queue of counter, QR and pickup orders by status: new, preparing, ready, done; timers; ticket printing                                                          | P-08, G-03, G-05                    | O M C K   | no   |
| `/shift`      | Shift and cash       | Open and close the shift, opening float, cash in and out, cash count, X-report, Z-report                                                                       | P-09, L-02                          | O M C     | no   |
| `/receipts`   | Receipts             | All fiscal receipts with search, reprint, send by SMS or email, refunds and voids with reasons                                                                 | P-04, P-05, P-06, L-01, L-04, L-05  | O M C A   | no   |
| `/menu`       | Menu                 | Categories, items, photos, variants, modifiers, prices, tax settings, stop list, recipe (tech card) per item                                                   | M-01..M-05                          | O M (C: stop list only) | yes: categories, items, prices, stop list |
| `/stock`      | Stock                | Tabs: ingredients and levels, supplies from suppliers, write-offs, stocktaking, low stock, food cost and margin                                                | I-01..I-07                          | O M (C: counts only) | no |
| `/staff`      | Staff                | Team and roles, invitations, schedule, time clock, payroll, tips split                                                                                         | F-04, S-01, S-02, S-03              | O M (C: own shifts) | yes: team, roles, invites |
| `/finance`    | Money                | Expenses, money accounts (cash, bank, terminal) and balances, monthly profit and loss                                                                          | R-03, R-04                          | O M A     | no   |
| `/reports`    | Reports              | Sales by period, hour, item, category, employee, payment, channel; legal tab: FOP income ledger, single tax totals, cash book, accountant export; Excel and PDF | R-02, R-05, R-06, L-06..L-09        | O M A     | no   |
| `/guests`     | Guests and loyalty   | Guest base, visits and spend, stamp card, cashback, promo codes, gift cards                                                                                    | C-01..C-05                          | O M       | no   |
| `/channels`   | Guest channels       | QR menu and table QR codes, website and domain, online ordering and pickup, online payments, reviews                                                           | G-01..G-06                          | O M       | no   |
| `/settings`   | Settings             | Business and legal profile, locations, taxes, PRRO and KEP keys, card terminal, printers, receipt layout, plan and billing, legal texts, audit log              | F-02, F-03, F-05, L-03, L-10, P-03, P-04, B-01, B-04 | O (M: printers, receipt layout) | yes: name, legal details |
| `/profile`    | Profile              | Own name, PIN for the till, businesses I belong to, language and theme, sign out                                                                               | F-01, F-04                          | everyone  | yes  |

### Guest pages (no CRM shell)

| Path                       | Page             | Contents                                                          | Roadmap IDs        |
| -------------------------- | ---------------- | ----------------------------------------------------------------- | ------------------ |
| `/m`                       | QR menu          | Menu, languages, stop list, order ahead for pickup, pay online     | G-01, G-03, G-04   |
| `/m?t=4`                   | Table order      | Same menu, the order goes to table 4                              | G-05               |
| `/m/review`                | Review           | Rating after an order, happy guests go to Google Maps             | G-06               |

GitHub Pages only serves static files, so guest pages take query parameters instead of path
segments: `s=<subdomain>` or `b=<businessId>` picks the business, `t=<table>` the table. On
`<subdomain>.waiter.cloud` the app opens `/m?s=<subdomain>` by itself. Without a business the page
shows the demo coffee shop. A live business shows its real menu; ordering and paying stay demo only
until orders open in the rules.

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
businesses/{businessId}/ingredients/{id}        unit, cost, level, minimum
businesses/{businessId}/supplies/{id}           supplier, lines, total
businesses/{businessId}/writeOffs/{id}
businesses/{businessId}/stocktakes/{id}
businesses/{businessId}/orders/{id}             channel, lines, status, guest, table
businesses/{businessId}/shifts/{id}             cashier, float, cash moves, totals
businesses/{businessId}/receipts/{id}           written by the API only (fiscal)
businesses/{businessId}/guests/{id}             loyalty balance, stamps, visits
businesses/{businessId}/promoCodes/{id}
businesses/{businessId}/giftCards/{id}
businesses/{businessId}/expenses/{id}
businesses/{businessId}/accounts/{id}
businesses/{businessId}/schedule/{id}
businesses/{businessId}/timeClock/{id}
businesses/{businessId}/audit/{id}              append only
```

`firestore.rules` currently opens `users`, `businesses`, `members`, `invites`, `subdomains`,
`locations`, `menuCategories` and `menuItems`; everything else stays closed until its page goes live.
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

## Server work for it.webart.work (later)

| Need                                        | Why Firebase alone is not enough                     | Roadmap IDs      |
| ------------------------------------------- | ---------------------------------------------------- | ---------------- |
| PRRO fiscal registration and KEP signing    | Private keys and tax server calls must stay server-side | L-01..L-05    |
| Automatic Z-report before the legal deadline | Scheduled job                                        | L-02             |
| Owner daily summary and low stock alerts    | Scheduled job, Telegram sending                      | R-05, I-06       |
| Online payment per business                 | Monobank token per business, webhook writes order status | G-04         |
| Digital receipts by SMS or email            | Provider secrets                                     | P-05             |
| Subscription billing for Waiter Cloud       | Recurring charges (the API already has platform subscriptions) | B-01   |

## Open questions

- Plan prices on the pricing and demo pages are placeholders.
- Demo seed data is in English (a fictional coffee shop, "Bean There"); a real business's own data
  is never translated.
- Paying a business directly needs its own Monobank token; until then online payment is demo only.
- Table QR codes are drawn as icons with links; real QR images need a small library (for example
  `qrcode`) or the API. Not added yet.
- New businesses are created on the `pro` plan, and owners can write their own `plan` field. Plans
  need billing (B-01) before the rules lock this down.
- Placeholders, `aria-label` texts and route titles are English only; the translate directive
  covers visible text.
- The demo ESV amount on the reports page is a sample figure, not the current legal minimum.
