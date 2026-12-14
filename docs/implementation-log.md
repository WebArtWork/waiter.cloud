# Implementation log

## 15 December 2026: Milestone 1, every CRM page live

Built in the `milestone-1-live` worktree. Nothing is committed or pushed, and the Firestore rules
were only checked with a dry run, not deployed.

### What works now (live, with Firestore)

- Till. Real menu, cart, counter or table order, loyalty by phone (new guests are added at
  payment), free item on the 6th visit, points, promo codes, manual discount for managers, cash with
  change, card or split. A sale needs an open shift and writes one batch: the order, the receipt,
  the stock write-off from recipes, loyalty and the promo code use. The batch is not awaited, so the
  till keeps working offline. Order numbers restart each day (`counters/{day}`).
- Orders. Live board for the bar screen with timers and a channel filter; staff take payment for
  unpaid guest orders (`/pos?order=<id>`); managers cancel unpaid orders.
- Shift. Open with a float, cash in and out, X report, close with a cash count and a Z report, and
  the closed shifts of the last 14 days. Reports say "Not fiscalized".
- Receipts. By day, search, reprint with the business's legal details, refund with a reason
  (owners and managers); a cash refund leaves the open shift's till.
- Stock. Ingredients with levels, minimums and unit cost; deliveries (add stock, update the cost
  and record a Supplies expense); write-offs with a reason; stock counts by cashiers; supplier
  orders for what runs low.
- Menu. Recipe per item (ingredient and amount per portion) with the food cost.
- Guests. Guest base from the till, loyalty rules, promo codes, reviews from the review page.
- Channels. Switch the QR menu, table orders and pickup orders on or off, number of tables, table
  links. Stored in the public `public/site` document.
- Guest menu. On a live business with a channel switched on, guests send real orders as anonymous
  users and follow the status; payment is at the counter.
- Dashboard, Money, Reports. Built from receipts: today's figures, revenue by hour, top sellers,
  open shift, low stock; expenses, accounts and profit and loss for three months; sales by payment,
  channel, cashier and hour, items with gross profit, income ledger with a single tax estimate,
  print and CSV.
- `LIVE_PAGES` lists every CRM page; a live session opens on the role's home page. The demo pages
  are unchanged for `/demo`.
- PRRO, Monobank and Telegram: client interface only (`feature/integrations/integrations.ts`, all
  switched off). The proposed it.webart.work endpoints are in `CRM.md` → Server API; they need the
  user's agreement first.

### Firestore

- Rules for `public/site`, `counters`, `orders` (guest create with limited fields, bar screen
  status only), `receipts` (created with `fiscal: null`, refunds by managers only), `shifts`
  (closed is final), stock, guests, promo codes, reviews, expenses and accounts.
- No new indexes: every query is on one field (`day` ranges, `status`).
- Dry run passed: `npx --yes firebase-tools deploy --only firestore:rules,firestore:indexes --project waiter-cloud --dry-run`.

### Checked

- `npx tsc -p tsconfig.app.json --noEmit` and `npm run build` (21 routes prerendered): pass.
- Browser at 375 px and 1280 px with a test live session: all 13 live pages open with no console
  errors and no page overflow; the ingredient sheet and shift forms lay out correctly.
- Translations: 105 new strings, English and Ukrainian, 541 keys in both files.

### Not checked

- Anything against real Firestore data: the new rules are not deployed, Google sign in needs a real
  account, and the Firestore emulator needs Java, which is not installed. The rules compile but were
  not exercised by tests.
- Offline sales and the clock-based order number fallback.

### Next steps

1. Deploy rules (`npm run rules`), sign in, set up the menu with recipes and ingredients, open a
   shift, sell, refund, close the shift, and send a guest order from `/m?s=<subdomain>`.
2. Agree the it.webart.work API in `CRM.md` → Server API (PRRO, Monobank per business, Telegram,
   Firebase Admin), then build it.
3. Sizes and add-ons on live menu items, gift cards, loyalty settings per business.

## 14 December 2026: Milestone 1, first pass

Built unattended from the plan agreed on 13 December. Nothing is committed or pushed, and the
Firestore rules were only checked with a dry run, not deployed.

### What works now

- Demo of the whole CRM. `/demo` lets a visitor pick a plan (Free, Start, Pro) and a role
  (owner, manager, cashier, bar screen, accountant), then walk through a sample coffee shop,
  "Bean There". Every page has a demo version with sample data, and clicks change only what is on
  the screen.
- Pages (see `CRM.md` for roles and contents): dashboard, till, orders, shift, receipts, menu,
  stock, staff, money, reports, guests, guest channels, settings and profile, plus login, onboarding,
  the guest menu `/m` and the review page `/m/review`.
- Till. Menu grid with sizes and add-ons, cart, loyalty lookup by phone with a free 6th coffee,
  promo codes, manual discount for managers, cash with change, card or split payment, and a receipt
  laid out like a fiscal one that you can print. Each receipt says it is not fiscalized.
- Legal reporting in the demo. Z report with a cash count, an FOP income ledger with a single tax
  estimate, printing, and CSV export for the accountant.
- Live, with Firestore:
  - Google sign in. Pending invites are accepted on sign in, and the business is picked after that.
  - Onboarding creates the business, the owner, the subdomain and the first location in one batch.
  - Live menu: categories, items, prices and the stop list.
  - Live staff: team list, role changes by the owner, invites by email.
  - Live settings: business name and legal details.
  - Guest menu on `<name>.waiter.cloud` (or `/m?s=<name>`) shows the real menu of that business.
- Layout. Phones get a bottom bar with four items for the role and a "More" sheet. Desktops get a
  sidebar. The marketing header and footer show only on the landing page.
- Guards. No role goes to `/demo`. In the demo, pages outside the plan redirect with a notice. A
  live account opens only live pages; other pages redirect with a "not connected yet" notice.
- Translations. 334 new strings, English and Ukrainian, same order. `npm run i18n` finds new
  keys.

### Firestore

- New rules for invites, subdomain claims, the bar screen role, and finding your own memberships and
  invites with collection group queries.
- Two single field indexes for those queries in `firestore.indexes.json`.
- Dry run passed: `npx --yes firebase-tools deploy --only firestore:rules,firestore:indexes --project waiter-cloud --dry-run`.
- To go live, run `npm run rules`. The live pages need these rules and indexes deployed first.

### Checked

- `npm run build`: passes, 21 routes prerendered.
- Browser, phone width (375 px): all 19 CRM, guest and entry pages load with no console errors and
  no page overflow. Wide tables scroll inside their card.
- Till flow on a phone: add an item with options, pay by card, see and print the receipt.
- Desktop (1280 px): sidebar and the three-column order board.
- Plan guard: a cashier on Start opening Stock lands on the till with a "Pro plan" notice.

### Not checked

- Live pages against real Firestore: the rules are not deployed, and signing in needs a real Google
  account.
- Printing on a real receipt printer.

### Next steps

1. Deploy rules and indexes (`npm run rules`), then try sign in, onboarding, the menu and invites with
   a real account.
2. Make the till, orders and shift live (orders open to guests in the rules).
3. PRRO with it.webart.work (decision 2 and the server table in `CRM.md`).
4. Monobank payments per business and Telegram alerts through it.webart.work.

See "Open questions" in `CRM.md` for decisions made on the user's behalf.
