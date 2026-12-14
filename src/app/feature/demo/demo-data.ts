import { tr } from '../../shared/i18n';

/**
 * Seed data of the demo coffee shop "Bean There". Static, shared by every demo page; demo pages copy
 * it into signals so visitors can click around without writing anywhere (CRM.md → Product shape).
 */

export type Channel = 'counter' | 'table' | 'pickup';
export type OrderStatus = 'new' | 'preparing' | 'ready' | 'done';
export type PayMethod = 'cash' | 'card' | 'online';

export interface Variant {
	name: string;
	price: number;
}

export interface ModifierGroup {
	name: string;
	required: boolean;
	options: { name: string; price: number }[];
}

export interface RecipeLine {
	ingredientId: string;
	amount: number;
}

export interface MenuItem {
	id: string;
	categoryId: string;
	name: string;
	description: string;
	price: number;
	variants: Variant[];
	modifiers: string[];
	tax: 'A' | 'B';
	available: boolean;
	recipe: RecipeLine[];
}

export interface Ingredient {
	id: string;
	name: string;
	unit: 'g' | 'ml' | 'pcs';
	level: number;
	minimum: number;
	cost: number;
	supplier: string;
}

export interface OrderLine {
	name: string;
	qty: number;
	price: number;
	note?: string;
}

export interface Order {
	id: string;
	number: number;
	channel: Channel;
	table?: number;
	pickupAt?: string;
	guest?: string;
	status: OrderStatus;
	minutes: number;
	lines: OrderLine[];
	paid: boolean;
}

export interface Receipt {
	id: string;
	number: string;
	time: string;
	date: string;
	cashier: string;
	method: PayMethod;
	lines: OrderLine[];
	discount: number;
	refunded: boolean;
}

export interface Member {
	id: string;
	name: string;
	email: string;
	role: 'owner' | 'manager' | 'cashier' | 'kitchen' | 'accountant';
	rate: number;
	salesPercent: number;
	status: 'active' | 'invited';
}

export interface Guest {
	id: string;
	name: string;
	phone: string;
	visits: number;
	spent: number;
	stamps: number;
	points: number;
	lastVisit: string;
}

export const CATEGORIES = [
	{ id: 'coffee', name: 'Coffee' },
	{ id: 'tea', name: 'Tea' },
	{ id: 'cold', name: 'Cold drinks' },
	{ id: 'bakery', name: 'Bakery' },
];

export const MODIFIERS: Record<string, ModifierGroup> = {
	milk: {
		name: 'Milk',
		required: false,
		options: [
			{ name: 'Regular milk', price: 0 },
			{ name: 'Oat milk', price: 15 },
			{ name: 'Lactose-free milk', price: 10 },
		],
	},
	syrup: {
		name: 'Syrup',
		required: false,
		options: [
			{ name: 'Vanilla', price: 12 },
			{ name: 'Caramel', price: 12 },
			{ name: 'Hazelnut', price: 12 },
		],
	},
	shot: { name: 'Extra', required: false, options: [{ name: 'Extra shot', price: 20 }] },
};

export const INGREDIENTS: Ingredient[] = [
	{ id: 'beans', name: 'Espresso beans', unit: 'g', level: 2400, minimum: 3000, cost: 0.9, supplier: 'Roastery 21' },
	{ id: 'milk', name: 'Milk 3.2%', unit: 'ml', level: 18000, minimum: 10000, cost: 0.042, supplier: 'Farm Dairy' },
	{ id: 'oat', name: 'Oat milk', unit: 'ml', level: 3500, minimum: 4000, cost: 0.11, supplier: 'Farm Dairy' },
	{ id: 'syrup', name: 'Syrups', unit: 'ml', level: 2600, minimum: 1000, cost: 0.35, supplier: 'Barista Supply' },
	{ id: 'tea', name: 'Loose tea', unit: 'g', level: 900, minimum: 300, cost: 1.4, supplier: 'Tea House' },
	{ id: 'croissant', name: 'Croissant dough', unit: 'pcs', level: 22, minimum: 20, cost: 18, supplier: 'City Bakery' },
	{ id: 'cheesecake', name: 'Cheesecake slice', unit: 'pcs', level: 6, minimum: 8, cost: 42, supplier: 'City Bakery' },
	{ id: 'cup300', name: 'Cups 300 ml', unit: 'pcs', level: 640, minimum: 300, cost: 2.6, supplier: 'Barista Supply' },
	{ id: 'cup400', name: 'Cups 400 ml', unit: 'pcs', level: 180, minimum: 200, cost: 3.1, supplier: 'Barista Supply' },
	{ id: 'lemon', name: 'Lemons', unit: 'pcs', level: 14, minimum: 6, cost: 7, supplier: 'Market' },
	{ id: 'ice', name: 'Ice', unit: 'g', level: 8000, minimum: 3000, cost: 0.01, supplier: 'In house' },
];

export const MENU: MenuItem[] = [
	{ id: 'espresso', categoryId: 'coffee', name: 'Espresso', description: 'Double ristretto from our house blend', price: 45, variants: [], modifiers: ['shot'], tax: 'A', available: true, recipe: [{ ingredientId: 'beans', amount: 18 }, { ingredientId: 'cup300', amount: 1 }] },
	{ id: 'americano', categoryId: 'coffee', name: 'Americano', description: 'Espresso with hot water', price: 50, variants: [{ name: 'M', price: 50 }, { name: 'L', price: 60 }], modifiers: ['milk', 'syrup', 'shot'], tax: 'A', available: true, recipe: [{ ingredientId: 'beans', amount: 18 }, { ingredientId: 'cup300', amount: 1 }] },
	{ id: 'cappuccino', categoryId: 'coffee', name: 'Cappuccino', description: 'Espresso with silky milk foam', price: 65, variants: [{ name: 'M', price: 65 }, { name: 'L', price: 78 }], modifiers: ['milk', 'syrup', 'shot'], tax: 'A', available: true, recipe: [{ ingredientId: 'beans', amount: 18 }, { ingredientId: 'milk', amount: 180 }, { ingredientId: 'cup300', amount: 1 }] },
	{ id: 'flatwhite', categoryId: 'coffee', name: 'Flat white', description: 'Double espresso, thin layer of milk', price: 75, variants: [], modifiers: ['milk', 'syrup'], tax: 'A', available: true, recipe: [{ ingredientId: 'beans', amount: 20 }, { ingredientId: 'milk', amount: 130 }, { ingredientId: 'cup300', amount: 1 }] },
	{ id: 'latte', categoryId: 'coffee', name: 'Latte', description: 'Espresso with plenty of milk', price: 70, variants: [{ name: 'M', price: 70 }, { name: 'L', price: 84 }], modifiers: ['milk', 'syrup', 'shot'], tax: 'A', available: true, recipe: [{ ingredientId: 'beans', amount: 18 }, { ingredientId: 'milk', amount: 250 }, { ingredientId: 'cup400', amount: 1 }] },
	{ id: 'raf', categoryId: 'coffee', name: 'Raf', description: 'Espresso whipped with cream and vanilla', price: 85, variants: [], modifiers: ['syrup'], tax: 'A', available: false, recipe: [{ ingredientId: 'beans', amount: 18 }, { ingredientId: 'milk', amount: 200 }, { ingredientId: 'syrup', amount: 15 }, { ingredientId: 'cup400', amount: 1 }] },
	{ id: 'blacktea', categoryId: 'tea', name: 'Black tea', description: 'Ceylon, served in a pot', price: 55, variants: [], modifiers: [], tax: 'A', available: true, recipe: [{ ingredientId: 'tea', amount: 6 }, { ingredientId: 'lemon', amount: 0.1 }] },
	{ id: 'greentea', categoryId: 'tea', name: 'Green tea', description: 'Sencha, served in a pot', price: 55, variants: [], modifiers: [], tax: 'A', available: true, recipe: [{ ingredientId: 'tea', amount: 6 }] },
	{ id: 'icelatte', categoryId: 'cold', name: 'Iced latte', description: 'Espresso, cold milk and ice', price: 80, variants: [], modifiers: ['milk', 'syrup'], tax: 'A', available: true, recipe: [{ ingredientId: 'beans', amount: 18 }, { ingredientId: 'milk', amount: 200 }, { ingredientId: 'ice', amount: 150 }, { ingredientId: 'cup400', amount: 1 }] },
	{ id: 'lemonade', categoryId: 'cold', name: 'Lemonade', description: 'Fresh lemon, mint and soda', price: 70, variants: [], modifiers: [], tax: 'A', available: true, recipe: [{ ingredientId: 'lemon', amount: 1 }, { ingredientId: 'ice', amount: 150 }, { ingredientId: 'cup400', amount: 1 }] },
	{ id: 'croissant', categoryId: 'bakery', name: 'Croissant', description: 'Butter croissant, baked every morning', price: 55, variants: [], modifiers: [], tax: 'A', available: true, recipe: [{ ingredientId: 'croissant', amount: 1 }] },
	{ id: 'cheesecake', categoryId: 'bakery', name: 'Cheesecake', description: 'New York cheesecake', price: 110, variants: [], modifiers: [], tax: 'A', available: true, recipe: [{ ingredientId: 'cheesecake', amount: 1 }] },
];

export const ORDERS: Order[] = [
	{ id: 'o1', number: 214, channel: 'counter', status: 'new', minutes: 1, paid: true, lines: [{ name: 'Cappuccino L', qty: 2, price: 78, note: 'Oat milk' }, { name: 'Croissant', qty: 1, price: 55 }] },
	{ id: 'o2', number: 215, channel: 'table', table: 4, status: 'new', minutes: 2, paid: false, lines: [{ name: 'Flat white', qty: 1, price: 75 }, { name: 'Cheesecake', qty: 1, price: 110 }] },
	{ id: 'o3', number: 211, channel: 'pickup', pickupAt: '10:15', guest: 'Iryna', status: 'preparing', minutes: 6, paid: true, lines: [{ name: 'Latte M', qty: 1, price: 70, note: 'Vanilla' }, { name: 'Americano L', qty: 1, price: 60 }] },
	{ id: 'o4', number: 212, channel: 'counter', status: 'preparing', minutes: 4, paid: true, lines: [{ name: 'Espresso', qty: 2, price: 45 }] },
	{ id: 'o5', number: 210, channel: 'table', table: 2, status: 'ready', minutes: 9, paid: true, lines: [{ name: 'Black tea', qty: 1, price: 55 }, { name: 'Croissant', qty: 2, price: 55 }] },
	{ id: 'o6', number: 208, channel: 'counter', status: 'done', minutes: 18, paid: true, lines: [{ name: 'Iced latte', qty: 1, price: 80 }] },
];

const line = (name: string, qty: number, price: number): OrderLine => ({ name, qty, price });

export const RECEIPTS: Receipt[] = [
	{ id: 'r214', number: '0214', time: '10:02', date: '2026-12-14', cashier: 'Olena Kovalenko', method: 'card', lines: [line('Cappuccino L', 2, 78), line('Croissant', 1, 55)], discount: 0, refunded: false },
	{ id: 'r213', number: '0213', time: '09:58', date: '2026-12-14', cashier: 'Olena Kovalenko', method: 'cash', lines: [line('Americano M', 1, 50)], discount: 0, refunded: false },
	{ id: 'r212', number: '0212', time: '09:51', date: '2026-12-14', cashier: 'Olena Kovalenko', method: 'card', lines: [line('Espresso', 2, 45)], discount: 0, refunded: false },
	{ id: 'r211', number: '0211', time: '09:40', date: '2026-12-14', cashier: 'Olena Kovalenko', method: 'online', lines: [line('Latte M', 1, 70), line('Vanilla', 1, 12), line('Americano L', 1, 60)], discount: 0, refunded: false },
	{ id: 'r210', number: '0210', time: '09:31', date: '2026-12-14', cashier: 'Olena Kovalenko', method: 'card', lines: [line('Black tea', 1, 55), line('Croissant', 2, 55)], discount: 16.5, refunded: false },
	{ id: 'r209', number: '0209', time: '09:12', date: '2026-12-14', cashier: 'Olena Kovalenko', method: 'cash', lines: [line('Flat white', 1, 75), line('Cheesecake', 1, 110)], discount: 0, refunded: true },
	{ id: 'r208', number: '0208', time: '08:55', date: '2026-12-14', cashier: 'Olena Kovalenko', method: 'card', lines: [line('Iced latte', 1, 80)], discount: 0, refunded: false },
	{ id: 'r207', number: '0207', time: '08:31', date: '2026-12-14', cashier: 'Olena Kovalenko', method: 'card', lines: [line('Cappuccino M', 3, 65), line('Croissant', 3, 55)], discount: 0, refunded: false },
];

export const MEMBERS: Member[] = [
	{ id: 'm1', name: 'Taras Melnyk', email: 'taras@beanthere.example', role: 'owner', rate: 0, salesPercent: 0, status: 'active' },
	{ id: 'm2', name: 'Iryna Shevchuk', email: 'iryna@beanthere.example', role: 'manager', rate: 120, salesPercent: 1, status: 'active' },
	{ id: 'm3', name: 'Olena Kovalenko', email: 'olena@beanthere.example', role: 'cashier', rate: 95, salesPercent: 3, status: 'active' },
	{ id: 'm4', name: 'Andrii Bondar', email: 'andrii@beanthere.example', role: 'cashier', rate: 95, salesPercent: 3, status: 'active' },
	{ id: 'm5', name: 'Bar tablet', email: 'bar@beanthere.example', role: 'kitchen', rate: 0, salesPercent: 0, status: 'active' },
	{ id: 'm6', name: 'Natalia Hrytsenko', email: 'books@accounting.example', role: 'accountant', rate: 0, salesPercent: 0, status: 'invited' },
];

/** Week schedule: member id → shifts per day (Mon..Sun), '' for a day off. */
export const SCHEDULE: Record<string, string[]> = {
	m2: ['09–18', '09–18', '09–18', '09–18', '09–18', '', ''],
	m3: ['07:30–15', '07:30–15', '', '', '07:30–15', '08–16', '08–16'],
	m4: ['14–21', '14–21', '07:30–15', '07:30–15', '14–21', '', ''],
};

export const TIME_CLOCK = [
	{ memberId: 'm3', name: 'Olena Kovalenko', in: '07:24', out: '', hours: 2.6 },
	{ memberId: 'm2', name: 'Iryna Shevchuk', in: '08:57', out: '', hours: 1.1 },
];

export const GUESTS: Guest[] = [
	{ id: 'g1', name: 'Iryna P.', phone: '+380 67 123 45 67', visits: 23, spent: 2185, stamps: 5, points: 66, lastVisit: '2026-12-14' },
	{ id: 'g2', name: 'Maksym T.', phone: '+380 50 222 11 33', visits: 11, spent: 1040, stamps: 2, points: 31, lastVisit: '2026-12-13' },
	{ id: 'g3', name: 'Olha R.', phone: '+380 63 456 78 90', visits: 41, spent: 3920, stamps: 0, points: 118, lastVisit: '2026-12-14' },
	{ id: 'g4', name: 'Dmytro L.', phone: '+380 66 111 22 33', visits: 3, spent: 260, stamps: 3, points: 8, lastVisit: '2026-12-02' },
	{ id: 'g5', name: 'Sofiia K.', phone: '+380 97 555 66 77', visits: 17, spent: 1610, stamps: 4, points: 48, lastVisit: '2026-12-11' },
	{ id: 'g6', name: 'Bohdan H.', phone: '+380 68 222 33 44', visits: 1, spent: 75, stamps: 1, points: 2, lastVisit: '2026-11-20' },
];

export const PROMO_CODES = [
	{ code: 'MORNING10', discount: '10%', until: '2026-12-31', used: 48, limit: 200 },
	{ code: 'FRIEND', discount: '50 ₴', until: '2027-01-31', used: 12, limit: 100 },
	{ code: 'STUDENT', discount: '15%', until: '2027-06-30', used: 87, limit: 0 },
];

export const GIFT_CARDS = [
	{ code: 'GC-4821', balance: 500, issued: '2026-11-28', owner: 'Olha R.' },
	{ code: 'GC-4822', balance: 250, issued: '2026-12-06', owner: 'Gift, unregistered' },
];

export const ACCOUNTS = [
	{ name: 'Cash register', kind: 'cash', balance: 4320 },
	{ name: 'Bank account (FOP)', kind: 'bank', balance: 86410 },
	{ name: 'Card terminal, not settled', kind: 'terminal', balance: 6150 },
];

export const EXPENSES = [
	{ date: '2026-12-12', category: 'Supplies', note: 'Roastery 21, coffee beans 10 kg', amount: 9000 },
	{ date: '2026-12-10', category: 'Rent', note: 'December rent', amount: 28000 },
	{ date: '2026-12-08', category: 'Utilities', note: 'Electricity, November', amount: 4210 },
	{ date: '2026-12-05', category: 'Supplies', note: 'Farm Dairy, milk', amount: 6300 },
	{ date: '2026-12-01', category: 'Salaries', note: 'Advance for December', amount: 22000 },
	{ date: '2026-12-01', category: 'Taxes', note: 'Single tax and social contribution', amount: 6900 },
];

/** Profit and loss by month: revenue, food cost, payroll, other expenses. */
export const PNL = [
	{ month: 'October', revenue: 412000, foodCost: 119500, payroll: 96000, expenses: 47800 },
	{ month: 'November', revenue: 438500, foodCost: 125100, payroll: 98000, expenses: 49200 },
	{ month: 'December (to date)', revenue: 186300, foodCost: 53400, payroll: 44000, expenses: 48110 },
];

/** Revenue by hour today, for the dashboard chart. */
export const SALES_BY_HOUR = [
	{ hour: '07', amount: 820 },
	{ hour: '08', amount: 3240 },
	{ hour: '09', amount: 4980 },
	{ hour: '10', amount: 2310 },
	{ hour: '11', amount: 0 },
	{ hour: '12', amount: 0 },
];

/** FOP income ledger, December (cash and card per day). */
export const INCOME_LEDGER = [
	{ date: '2026-12-01', cash: 3120, card: 11840 },
	{ date: '2026-12-02', cash: 2880, card: 12410 },
	{ date: '2026-12-03', cash: 3410, card: 13020 },
	{ date: '2026-12-04', cash: 2760, card: 12260 },
	{ date: '2026-12-05', cash: 4120, card: 15880 },
	{ date: '2026-12-06', cash: 4890, card: 17420 },
	{ date: '2026-12-07', cash: 4210, card: 16140 },
];

export const CASH_MOVES = [
	{ time: '07:58', kind: 'float', note: 'Opening float', amount: 1000 },
	{ time: '09:20', kind: 'out', note: 'Milk from the shop next door', amount: -180 },
];

export const REVIEWS = [
	{ guest: 'Iryna P.', rating: 5, text: 'Best flat white on the street, and fast too.', date: '2026-12-13', sentToGoogle: true },
	{ guest: 'Guest', rating: 3, text: 'Waited 10 minutes for a pickup order.', date: '2026-12-12', sentToGoogle: false },
	{ guest: 'Maksym T.', rating: 5, text: 'Friendly team, great croissants.', date: '2026-12-10', sentToGoogle: true },
];

export const AUDIT_LOG = [
	{ time: '10:05', who: 'Iryna Shevchuk', action: 'Raf put on the stop list' },
	{ time: '09:31', who: 'Iryna Shevchuk', action: '15% discount on receipt 0210' },
	{ time: '09:20', who: 'Olena Kovalenko', action: 'Cash out 180 ₴: milk' },
	{ time: '09:14', who: 'Iryna Shevchuk', action: 'Refund of receipt 0209: wrong order' },
	{ time: '07:58', who: 'Olena Kovalenko', action: 'Shift opened with 1 000 ₴ float' },
];

export const LEGAL = {
	legalName: 'FOP Melnyk Taras Ivanovych',
	taxId: '3012345678',
	taxGroup: tr('Single tax, group 3 (5%)'),
	vat: false,
	address: 'Khreshchatyk 12, Kyiv, 01001',
	prro: tr('Not connected'),
};

export const lineTotal = (lines: OrderLine[]) => lines.reduce((sum, item) => sum + item.qty * item.price, 0);

export const receiptTotal = (receipt: Receipt) => lineTotal(receipt.lines) - receipt.discount;

export const itemCost = (item: MenuItem) =>
	item.recipe.reduce(
		(sum, part) => sum + part.amount * (INGREDIENTS.find((ingredient) => ingredient.id === part.ingredientId)?.cost ?? 0),
		0,
	);
