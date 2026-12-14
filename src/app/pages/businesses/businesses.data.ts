import { tr } from '../../shared/i18n';

/** A demo screen captured from the CRM; files live in `src/assets/images/screens/<language>/`. */
export type Screen =
	| 'dashboard'
	| 'pos'
	| 'orders'
	| 'shift'
	| 'receipts'
	| 'menu'
	| 'stock'
	| 'staff'
	| 'finance'
	| 'reports'
	| 'guests'
	| 'channels'
	| 'guest-menu';

export interface Scenario {
	title: string;
	text: string;
	screen: Screen;
	/** Screenshot caption: what the reader sees on it. */
	caption: string;
}

export interface BusinessType {
	slug: string;
	icon: string;
	name: string;
	/** One line for the list card. */
	summary: string;
	/** Route meta: page title and description (English, like every route title). */
	metaTitle: string;
	metaDescription: string;
	heading: string;
	intro: string;
	scenarios: Scenario[];
	/** What this kind of business still waits for, from the roadmap. */
	later: string[];
}

export const BUSINESS_TYPES: BusinessType[] = [
	{
		slug: 'coffee-shop',
		icon: 'coffee',
		name: tr('Coffee shop'),
		summary: tr('Fast counter sales, a QR menu and a shift that closes itself in minutes.'),
		metaTitle: 'Software for coffee shops',
		metaDescription:
			'How Waiter Cloud runs a coffee shop day: the till, fiscal receipts, QR menu, stock by recipe, staff and the Z-report.',
		heading: tr('Waiter Cloud for coffee shops'),
		intro: tr('Coffee shops are our first focus. A barista sells at the counter, guests order from the QR menu, and the owner sees the whole day from a phone.'),
		scenarios: [
			{
				title: tr('The morning rush at the counter'),
				text: tr('The barista taps drinks on a tablet or phone, takes cash or card and the receipt goes out. Items on the stop list are greyed out, so nobody sells what has run out.'),
				screen: 'pos',
				caption: tr('The till with categories and a stop list'),
			},
			{
				title: tr('Guests order from the table'),
				text: tr('A QR code on the table opens your menu in the browser, without an app. The guest picks drinks, and the order lands on the barista screen.'),
				screen: 'guest-menu',
				caption: tr('The guest menu opened from a QR code'),
			},
			{
				title: tr('Milk and beans are counted for you'),
				text: tr('Every cappuccino writes off its recipe: coffee, milk and a cup. You see what is running low before the morning, not during it.'),
				screen: 'stock',
				caption: tr('Stock levels with items running low'),
			},
			{
				title: tr('Closing the shift'),
				text: tr('At the end of the day the cashier counts the cash, the system shows the expected amount and the shift closes with a Z-report.'),
				screen: 'shift',
				caption: tr('The shift with cash, card and refunds'),
			},
		],
		later: [tr('Pickup orders paid online'), tr('Happy hours and 1+1 offers')],
	},
	{
		slug: 'cafe',
		icon: 'local_cafe',
		name: tr('Cafe'),
		summary: tr('Table orders, a kitchen screen and food cost for every dish.'),
		metaTitle: 'Software for cafes',
		metaDescription:
			'How Waiter Cloud covers a cafe: table orders from the QR menu, an order screen for the kitchen, food cost and daily reports.',
		heading: tr('Waiter Cloud for cafes'),
		intro: tr('A cafe adds food and tables to coffee. Waiter Cloud keeps one menu for the counter, the tables and the kitchen, so every order reaches the right person.'),
		scenarios: [
			{
				title: tr('Orders from every table in one list'),
				text: tr('Orders from the till and from table QR codes come into one list. The kitchen sees what to cook, and staff see what is ready to serve.'),
				screen: 'orders',
				caption: tr('Orders in progress with their status'),
			},
			{
				title: tr('A QR code on each table'),
				text: tr('Print the codes from the guest channels page. Each one opens the menu with the table number already filled in.'),
				screen: 'channels',
				caption: tr('Your site and table QR codes'),
			},
			{
				title: tr('One menu for the till, the QR menu and the website'),
				text: tr('Change a price or add a dish once, and it updates on the till, the QR menu and the website at the same time.'),
				screen: 'menu',
				caption: tr('The menu with categories and dishes'),
			},
			{
				title: tr('See which dishes make money'),
				text: tr('Reports show sales, revenue and gross profit for every item, so you know what to promote and what to drop.'),
				screen: 'reports',
				caption: tr('Sales and gross profit by item'),
			},
		],
		later: [tr('Floor plan and waiter mode'), tr('Call waiter and ask for the bill'), tr('Table booking')],
	},
	{
		slug: 'bakery',
		icon: 'bakery_dining',
		name: tr('Bakery'),
		summary: tr('Daily batches, write-offs at closing and loyal regulars.'),
		metaTitle: 'Software for bakeries',
		metaDescription:
			'How Waiter Cloud helps a bakery: quick sales of pastries and bread, stock and write-offs, a stamp card for regulars and profit by month.',
		heading: tr('Waiter Cloud for bakeries'),
		intro: tr('A bakery sells many small items to the same people every day. Waiter Cloud keeps the line moving and shows what is left at the end of the day.'),
		scenarios: [
			{
				title: tr('A quick sale of a croissant and a coffee'),
				text: tr('Bakery and drinks sit in their own tabs on the till. Two taps add them, and one more takes the payment.'),
				screen: 'pos',
				caption: tr('The till with the bakery tab'),
			},
			{
				title: tr('Leftovers and write-offs'),
				text: tr('At closing, count what is left and write off the rest. The stock count shows the difference between what was expected and what you counted.'),
				screen: 'stock',
				caption: tr('Stocktaking with expected and counted amounts'),
			},
			{
				title: tr('Regulars come back for the stamp card'),
				text: tr('Every sixth coffee is free, or points come back from each purchase. The till offers the reward on its own.'),
				screen: 'guests',
				caption: tr('Guests, the stamp card and points'),
			},
			{
				title: tr('Profit by month'),
				text: tr('Revenue, food cost, payroll and other expenses add up to the profit of each month.'),
				screen: 'finance',
				caption: tr('Money and profit by month'),
			},
		],
		later: [tr('Pickup orders paid online'), tr('Production for several points of sale')],
	},
	{
		slug: 'restaurant',
		icon: 'restaurant',
		name: tr('Restaurant'),
		summary: tr('Staff, shifts and payroll, with tables and delivery on the way.'),
		metaTitle: 'Software for restaurants',
		metaDescription:
			'How Waiter Cloud supports a restaurant: the menu, orders, staff and payroll, money and reports, with tables and delivery on the roadmap.',
		heading: tr('Waiter Cloud for restaurants'),
		intro: tr('Restaurants are the second milestone. The base already works for them: one menu, orders, staff, money and reports. Tables, booking and delivery come next.'),
		scenarios: [
			{
				title: tr('The day at a glance'),
				text: tr('The dashboard shows revenue, the number of receipts, the average check and the open shift, on any phone.'),
				screen: 'dashboard',
				caption: tr('The owner dashboard for today'),
			},
			{
				title: tr('Staff, hours and payroll'),
				text: tr('Staff clock in and out from the till with a PIN. Hours, the rate and the sales bonus make up the payroll for the month.'),
				screen: 'staff',
				caption: tr('Staff with hours and payroll'),
			},
			{
				title: tr('Every receipt in one place'),
				text: tr('Find any receipt, print it again or make a refund. Refunds show up in the shift and in the reports.'),
				screen: 'receipts',
				caption: tr('Receipts with refund and reprint'),
			},
			{
				title: tr('Money and expenses'),
				text: tr('See money on every account, expenses for the month and the profit after food cost and payroll.'),
				screen: 'finance',
				caption: tr('Accounts, expenses and profit'),
			},
		],
		later: [
			tr('Floor plan and waiter mode'),
			tr('Table booking'),
			tr('Own delivery and courier services'),
			tr('Orders from delivery platforms in one place'),
		],
	},
	{
		slug: 'kiosk',
		icon: 'storefront',
		name: tr('Coffee to go and kiosk'),
		summary: tr('One person, one phone and everything the law requires.'),
		metaTitle: 'Software for coffee kiosks',
		metaDescription:
			'How Waiter Cloud runs a coffee kiosk or a coffee to go point: a till on a phone, fiscal receipts, the shift report and the income ledger.',
		heading: tr('Waiter Cloud for coffee kiosks'),
		intro: tr('A kiosk is often one person with a phone. Waiter Cloud puts the till, the receipts and the paperwork in one app.'),
		scenarios: [
			{
				title: tr('A till on your phone'),
				text: tr('No separate terminal needed: the till runs in the browser on a phone or a tablet.'),
				screen: 'pos',
				caption: tr('The till on a phone screen'),
			},
			{
				title: tr('Shift with X and Z reports'),
				text: tr('Open the shift in the morning, check the cash during the day and close it with a Z-report in the evening.'),
				screen: 'shift',
				caption: tr('The open shift and its totals'),
			},
			{
				title: tr('The income ledger is ready'),
				text: tr('Cash and card income is collected day by day into the ledger for sole proprietors, with the single tax calculated.'),
				screen: 'reports',
				caption: tr('Sales report and the income ledger'),
			},
			{
				title: tr('Your own menu website'),
				text: tr('Guests open your menu by a QR code on the window or by your link, and can order ahead for pickup.'),
				screen: 'channels',
				caption: tr('Your site and QR codes'),
			},
		],
		later: [tr('Pickup orders paid online'), tr('Branded guest app')],
	},
];

export const BUSINESS_BY_SLUG: Record<string, BusinessType> = Object.fromEntries(
	BUSINESS_TYPES.map((type) => [type.slug, type]),
);
