# Waiter Cloud product roadmap (draft for approval)

Status legend: `proposed` (waiting for approval), `approved`, `later`, `rejected`.
Every feature has an ID so it can be approved one by one.

The goal of Milestone 1 is that a single coffee shop in Ukraine can run its whole business day in
Waiter Cloud: open the shift, sell, issue fiscal receipts, track stock and staff, close the shift and
hand the accountant everything the law requires. Milestones 2 and 3 reach feature parity with the
leading QR-ordering platforms on the market (online ordering, delivery, marketing, chains) and go
beyond them with a full POS and back office.

## Milestone 1: a coffee shop from A to Z

### Foundation

| ID   | Feature                    | What it covers                                                                                                     | Status   |
| ---- | -------------------------- | ------------------------------------------------------------------------------------------------------------------ | -------- |
| F-01 | Sign up and sign in        | Owner registration by email or phone, password reset, sessions on several devices                                  | proposed |
| F-02 | Business and legal profile | Legal entity (FOP or LLC), tax ID (RNOKPP / EDRPOU), single tax group, VAT payer flag, address, opening hours      | proposed |
| F-03 | Locations                  | One or more points of sale under one business; Milestone 1 needs one, the model must allow many                   | proposed |
| F-04 | Staff accounts and roles   | Owner, manager, barista/cashier; permissions per role; quick PIN login on the till                                 | proposed |
| F-05 | Audit log                  | Who did what and when: voids, refunds, discounts, price changes, cash withdrawals                                   | proposed |
| F-06 | Offline-first sync         | Till keeps working without internet and syncs orders, receipts and stock when back online                          | proposed |

### Menu and products

| ID   | Feature                  | What it covers                                                                      | Status   |
| ---- | ------------------------ | ----------------------------------------------------------------------------------- | -------- |
| M-01 | Menu catalog             | Categories, items, photos, descriptions, prices, sort order, visibility per channel | proposed |
| M-02 | Variants and modifiers   | Sizes (S/M/L), milk types, syrups, extra shot; required and optional groups         | proposed |
| M-03 | Stop list                | Mark items as sold out on the till and in every guest channel at once               | proposed |
| M-04 | Tax settings per item    | Tax group/letter, VAT rate, UKTZED code where needed, excise flag                   | proposed |
| M-05 | Recipes (tech cards)     | Ingredients and quantities per item and per modifier, used for stock and food cost  | proposed |

### Point of sale (till)

| ID   | Feature                   | What it covers                                                                                 | Status   |
| ---- | ------------------------- | ---------------------------------------------------------------------------------------------- | -------- |
| P-01 | POS app                   | Fast order entry on a tablet or phone (PWA), modifiers, comments, open orders, takeaway flag   | proposed |
| P-02 | Payments at the counter   | Cash with change calculation, card, split payment, mixed payment                               | proposed |
| P-03 | Card terminal integration | Send the amount to a bank POS terminal and receive the result (start with one Ukrainian bank)  | proposed |
| P-04 | Receipt printing          | ESC/POS thermal printers (USB, network, Bluetooth), receipt layout with the fiscal QR code     | proposed |
| P-05 | Digital receipts          | Send the receipt by SMS, email or messenger link instead of paper                              | proposed |
| P-06 | Refunds and voids         | Item and full refunds with reasons, manager approval, linked return receipt                     | proposed |
| P-07 | Discounts                 | Manual discounts with limits per role, fixed or percent, per item or per order                 | proposed |
| P-08 | Order screen (KDS)        | Screen for baristas/kitchen with order queue, statuses and timers; ticket printing as fallback | proposed |
| P-09 | Shift and cash drawer     | Open/close shift, opening float, cash in/out (service deposit and withdrawal), cash count      | proposed |

### Fiscal and legal reporting (Ukraine)

| ID   | Feature                        | What it covers                                                                                                                 | Status   |
| ---- | ------------------------------ | ------------------------------------------------------------------------------------------------------------------------------ | -------- |
| L-01 | Software cash register (PRRO)  | Fiscal sale and return receipts registered with the State Tax Service, either through a PRRO provider API or our own PRRO     | proposed |
| L-02 | Fiscal shifts and Z-reports    | Open and close the fiscal shift, X-report during the day, Z-report at closing, automatic closing before the legal deadline     | proposed |
| L-03 | Qualified e-signature (KEP)    | Upload and store cashier KEP keys securely, assign a key to each cashier, expiry reminders                                     | proposed |
| L-04 | Offline fiscal mode            | Fiscal numbers reserved for offline sessions, later delivery of offline receipts to the tax server                             | proposed |
| L-05 | Fiscal receipts for online pay | Fiscalize QR and online orders paid by card online, so every channel produces a legal receipt                                  | proposed |
| L-06 | FOP income ledger              | Electronic income ledger (knyha obliku dokhodiv) filled from sales, per day and per payment type                              | proposed |
| L-07 | Single tax helper              | Income totals per quarter and year for the single tax declaration, limit warnings for the FOP group                            | proposed |
| L-08 | Accountant exports             | Excel/CSV exports and an export format for popular Ukrainian accounting software; read-only accountant role                   | proposed |
| L-09 | Cash book where required       | Electronic cash operations log for legal entities that must keep it                                                            | proposed |
| L-10 | Legal pages and consent        | Privacy policy, cookie policy, terms of service, guest data consent, data processing records                                   | proposed |

### Inventory and purchasing

| ID   | Feature                  | What it covers                                                                     | Status   |
| ---- | ------------------------ | ---------------------------------------------------------------------------------- | -------- |
| I-01 | Ingredients and goods    | Units (g, ml, pcs), unit conversion, packaging, cost price                         | proposed |
| I-02 | Suppliers and supplies   | Supplier list, incoming invoices, price history, payment status                    | proposed |
| I-03 | Automatic write-off      | Ingredients written off by recipe on every sale, including modifiers               | proposed |
| I-04 | Manual write-offs        | Waste, spoilage, staff meals, with reasons and responsible person                  | proposed |
| I-05 | Stocktaking              | Inventory count on a phone, discrepancy report, adjustments                        | proposed |
| I-06 | Low stock alerts         | Minimum levels per ingredient, alerts in the app and in Telegram                   | proposed |
| I-07 | Food cost and margin     | Cost and margin per item, changes when supplier prices change                      | proposed |

### Staff

| ID   | Feature                  | What it covers                                                                     | Status   |
| ---- | ------------------------ | ---------------------------------------------------------------------------------- | -------- |
| S-01 | Schedule and time clock  | Shift schedule, clock in/out on the till, hours worked                             | proposed |
| S-02 | Payroll calculation      | Hourly rate, percent of sales, bonuses and fines, payroll report per period        | proposed |
| S-03 | Tips                     | Tips by card on the receipt or by QR, split between staff on the shift            | proposed |

### Money and reports

| ID   | Feature                  | What it covers                                                                                     | Status   |
| ---- | ------------------------ | -------------------------------------------------------------------------------------------------- | -------- |
| R-01 | Live dashboard           | Revenue, receipts, average check, top sellers, open shift status                                   | proposed |
| R-02 | Sales reports            | By period, hour, item, category, employee, payment type, channel                                   | proposed |
| R-03 | Expenses and accounts    | Rent, utilities, salaries and other expenses; cash, bank and terminal accounts with balances       | proposed |
| R-04 | Profit and loss          | Simple monthly P&L: revenue, food cost, payroll, expenses, profit                                  | proposed |
| R-05 | Owner daily summary      | End of day report in Telegram or email                                                             | proposed |
| R-06 | Exports                  | Every report exportable to Excel and PDF                                                           | proposed |

### Guest channels (parity with the market's free tier)

| ID   | Feature                   | What it covers                                                                                 | Status   |
| ---- | ------------------------- | ---------------------------------------------------------------------------------------------- | -------- |
| G-01 | QR menu                   | Web menu without an app, photos, allergens, languages, linked to the same catalog and stop list | proposed |
| G-02 | Website on own domain     | Branded mini site with menu, hours, contacts and SEO, connected to a custom domain              | proposed |
| G-03 | Order ahead for pickup    | Guest orders online and picks up at the counter; order goes straight to the till and KDS       | proposed |
| G-04 | Online payments           | Card, Apple Pay and Google Pay through a Ukrainian payment provider                             | proposed |
| G-05 | QR order to table         | Order and reorder from the table without a waiter                                              | proposed |
| G-06 | Reviews                   | Collect ratings after the order, route happy guests to Google Maps, private negative feedback  | proposed |

### Loyalty basics

| ID   | Feature                  | What it covers                                                                     | Status   |
| ---- | ------------------------ | ---------------------------------------------------------------------------------- | -------- |
| C-01 | Guest base (CRM)         | Guest profiles by phone, order history, visit frequency, total spent               | proposed |
| C-02 | Promo codes              | Codes with limits, dates and channels                                              | proposed |
| C-03 | Stamp card               | "Every 6th coffee free" style program, digital, works on the till and online       | proposed |
| C-04 | Cashback points          | Points per purchase, redeemable on the till and online                             | proposed |
| C-05 | Gift cards               | Sell and redeem gift certificates                                                  | proposed |

### Waiter Cloud as a business

| ID   | Feature                    | What it covers                                                                  | Status   |
| ---- | -------------------------- | ------------------------------------------------------------------------------- | -------- |
| B-01 | Plans and billing          | Our own subscription plans, free tier, invoices, payment by card or bank account | proposed |
| B-02 | Onboarding wizard          | Guided setup: business, menu import, printer, PRRO, first sale                  | proposed |
| B-03 | Menu import                | Import menu and items from Excel and from other POS exports                     | proposed |
| B-04 | Support channel            | In-app chat and Telegram support                                                | proposed |
| B-05 | Website: pricing and FAQ   | Pricing page, FAQ, policies and an early access form on waiter.cloud            | proposed |

## Milestone 2: restaurants, delivery and marketing

| ID    | Feature                        | What it covers                                                                              | Status   |
| ----- | ------------------------------ | ------------------------------------------------------------------------------------------- | -------- |
| D-01  | Own delivery                   | Delivery zones, fees and minimum order, delivery time slots                                 | proposed |
| D-02  | Courier bot                    | Telegram bot for own couriers: assigned orders, route, status updates                       | proposed |
| D-03  | Courier service integration    | Call a courier from on-demand delivery services (Glovo on-demand, Bond, Uklon Delivery)    | proposed |
| D-04  | Marketplace orders in one place| Orders from Glovo, Bolt Food and others arrive in Waiter Cloud, no extra tablets            | proposed |
| D-05  | Marketplace menu sync          | Manage menu, prices and stop list for every marketplace from one place                      | proposed |
| T-01  | Table booking                  | Online booking, Google integration, calendar, reminders                                     | proposed |
| T-02  | Floor plan and waiter mode     | Halls and tables, waiter app, bill per table, split bill, courses                           | proposed |
| T-03  | Call waiter and ask for bill   | Buttons in the QR menu that notify staff                                                    | proposed |
| T-04  | Tips per waiter                | Online tips to a specific waiter                                                            | proposed |
| K-01  | Email marketing                | Campaigns and automated retention emails                                                    | proposed |
| K-02  | SMS marketing                  | Campaigns and automated retention SMS                                                       | proposed |
| K-03  | Automated notifications        | "We miss you", birthday, order status and feedback requests                                 | proposed |
| K-04  | Happy hours and 1+1            | Time based promotions and bundle offers                                                     | proposed |
| K-05  | Upsell suggestions             | "Add a croissant?" prompts on the till and online                                           | proposed |
| K-06  | Marketing analytics and pixels | Google Tag, Meta Pixel, TikTok Pixel, channel and campaign reports                          | proposed |
| K-07  | Guest segmentation             | Segments by last order, frequency, spend; target campaigns to a segment                     | proposed |
| A-01  | AI photo editor                | Improve menu photos with monthly generation limits per plan                                 | proposed |
| X-01  | Excise goods                   | Alcohol and tobacco: licenses, excise stamps, separate tax handling                         | proposed |

## Milestone 3: chains, apps and AI

| ID    | Feature                       | What it covers                                                                         | Status   |
| ----- | ----------------------------- | -------------------------------------------------------------------------------------- | -------- |
| N-01  | Chain admin panel             | All locations in one panel, shared menu with local prices and stop lists               | proposed |
| N-02  | Multi-brand                   | Several brands (for example dark kitchens) on one account                              | proposed |
| N-03  | Chain-wide loyalty            | One loyalty program and guest base across every location                               | proposed |
| N-04  | Central warehouse             | Transfers between locations, central purchasing, production                            | proposed |
| N-05  | Branded guest app             | Own app in App Store and Google Play                                                   | proposed |
| N-06  | Courier app                   | Native app for own couriers                                                            | proposed |
| A-02  | Automatic menu translation    | Menu translated into many languages automatically                                      | proposed |
| A-03  | AI review replies             | Draft replies to guest reviews                                                         | proposed |
| A-04  | AI analytics assistant        | Ask questions about your business in plain language                                    | proposed |
| A-05  | AI marketing content          | Generate posts, campaigns and promotions                                               | proposed |
| Z-01  | Public API and webhooks       | Integrations for partners and larger customers                                         | proposed |
| Z-02  | Third party POS integration   | Connect to other POS systems for customers who keep their current till                 | proposed |
