# Implementation log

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
