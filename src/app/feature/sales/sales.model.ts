import type { LiveDoc } from '../firebase/business-collection';
import { tr } from '../../shared/i18n';

/**
 * Live sales data in Firestore (CRM.md → Data model). Amounts are hryvnias, times are epoch
 * milliseconds, `day` is the local calendar day `YYYY-MM-DD` so reports can query by range without
 * composite indexes.
 */

export type Channel = 'counter' | 'table' | 'pickup';
export type OrderStatus = 'new' | 'preparing' | 'ready' | 'done' | 'cancelled';
export type PayMethod = 'cash' | 'card' | 'split' | 'online';

export const METHOD_LABEL: Record<PayMethod, string> = {
	cash: tr('Cash'),
	card: tr('Card'),
	split: tr('Split'),
	online: tr('Online'),
};

export const CHANNEL_LABEL: Record<Channel, string> = {
	counter: tr('Counter'),
	table: tr('Table'),
	pickup: tr('Pickup'),
};

export interface SaleLine {
	itemId: string;
	categoryId: string;
	name: string;
	qty: number;
	price: number;
	note?: string;
}

export interface RecipeLine {
	ingredientId: string;
	amount: number;
}

export interface LiveMenuItem extends LiveDoc {
	categoryId: string;
	name: string;
	description: string;
	price: number;
	available: boolean;
	recipe?: RecipeLine[];
}

export interface LiveCategory extends LiveDoc {
	name: string;
	order: number;
}

export interface LiveOrder extends LiveDoc {
	number: number;
	channel: Channel;
	table?: string;
	pickupIn?: number;
	guestName?: string;
	status: OrderStatus;
	lines: SaleLine[];
	total: number;
	paid: boolean;
	receiptId?: string;
	/** `staff` from the till, `guest` from the QR menu (anonymous account). */
	source: 'staff' | 'guest';
	createdBy: string;
	createdAt: number;
	statusAt?: number;
	day: string;
}

export interface Refund {
	at: number;
	by: string;
	byName: string;
	reason: string;
	shiftId: string;
}

/** Filled by it.webart.work once PRRO is connected (CRM.md → PRRO); null until then. */
export interface FiscalInfo {
	status: 'pending' | 'done' | 'error';
	fiscalNumber?: string;
	url?: string;
	error?: string;
}

export interface LiveReceipt extends LiveDoc {
	number: string;
	orderId: string;
	shiftId: string;
	channel: Channel;
	createdAt: number;
	day: string;
	cashier: string;
	cashierName: string;
	method: PayMethod;
	cash: number;
	card: number;
	lines: SaleLine[];
	subtotal: number;
	discount: number;
	total: number;
	/** Food cost of the sale from recipes and ingredient costs at that moment. */
	cost: number;
	guestId?: string;
	promo?: string;
	refunded: boolean;
	refund?: Refund;
	fiscal: FiscalInfo | null;
}

export interface CashMove {
	at: number;
	amount: number;
	note: string;
	by: string;
}

export interface ShiftTotals {
	receipts: number;
	cash: number;
	card: number;
	refunds: number;
	cashRefunds: number;
	discounts: number;
}

export interface LiveShift extends LiveDoc {
	status: 'open' | 'closed';
	day: string;
	openedAt: number;
	openedBy: string;
	openedByName: string;
	float: number;
	moves: CashMove[];
	closedAt?: number;
	closedByName?: string;
	counted?: number;
	expected?: number;
	totals?: ShiftTotals;
}

export type Unit = 'g' | 'ml' | 'pcs';

export interface LiveIngredient extends LiveDoc {
	name: string;
	unit: Unit;
	level: number;
	minimum: number;
	cost: number;
	supplier: string;
	countedAt?: number;
}

export interface LiveGuest extends LiveDoc {
	name: string;
	phone: string;
	visits: number;
	spent: number;
	stamps: number;
	points: number;
	lastVisit: string;
}

export interface LivePromo extends LiveDoc {
	code: string;
	percent: number;
	amount: number;
	until: string;
	used: number;
	limit: number;
	active: boolean;
}

/** Public settings of the guest site: `businesses/{id}/public/site`. */
export interface SiteSettings {
	name: string;
	subdomain: string;
	tables: number;
	channels: { menu: boolean; table: boolean; pickup: boolean };
}

export const DEFAULT_SITE: SiteSettings = {
	name: '',
	subdomain: '',
	tables: 6,
	channels: { menu: true, table: false, pickup: false },
};

/** Loyalty rules (C-02, C-03): every 6th visit gets the cheapest item free, 3% back as points. */
export const STAMPS_FOR_REWARD = 6;
export const POINTS_SHARE = 0.03;

export const lineSum = (lines: SaleLine[]) => lines.reduce((total, line) => total + line.qty * line.price, 0);

export const round2 = (value: number) => Math.round(value * 100) / 100;

/** Local calendar day `YYYY-MM-DD` (Kyiv time on the device). */
export const dayOf = (time: number | Date = Date.now()) => {
	const date = new Date(time);
	const pad = (value: number) => String(value).padStart(2, '0');
	return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
};

export const daysAgo = (days: number) => dayOf(Date.now() - days * 86_400_000);

export const timeOf = (time: number) => {
	const date = new Date(time);
	return `${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`;
};

export const phoneDigits = (phone: string) => phone.replace(/\D/g, '');

/** Ingredient use of a sale: recipe amount × quantity, summed per ingredient. */
export function recipeUsage(lines: SaleLine[], items: Map<string, LiveMenuItem>) {
	const usage = new Map<string, number>();
	for (const line of lines) {
		for (const part of items.get(line.itemId)?.recipe ?? []) {
			usage.set(part.ingredientId, (usage.get(part.ingredientId) ?? 0) + part.amount * line.qty);
		}
	}
	return usage;
}

export function usageCost(usage: Map<string, number>, ingredients: Map<string, LiveIngredient>) {
	let cost = 0;
	for (const [id, amount] of usage) cost += amount * (ingredients.get(id)?.cost ?? 0);
	return round2(cost);
}

/** Shift totals from its receipts (sales in the shift, refunds made during the shift). */
export function shiftTotals(shiftId: string, receipts: LiveReceipt[]): ShiftTotals {
	const sold = receipts.filter((receipt) => receipt.shiftId === shiftId);
	const refunded = receipts.filter((receipt) => receipt.refund?.shiftId === shiftId);

	return {
		receipts: sold.length,
		cash: round2(sold.reduce((total, receipt) => total + receipt.cash, 0)),
		card: round2(sold.reduce((total, receipt) => total + receipt.card, 0)),
		refunds: round2(refunded.reduce((total, receipt) => total + receipt.total, 0)),
		cashRefunds: round2(refunded.reduce((total, receipt) => total + receipt.cash, 0)),
		discounts: round2(sold.reduce((total, receipt) => total + receipt.discount, 0)),
	};
}

export const expectedCash = (shift: LiveShift, totals: ShiftTotals) =>
	round2(shift.float + shift.moves.reduce((total, move) => total + move.amount, 0) + totals.cash - totals.cashRefunds);

/** A live receipt in the shape the receipt view prints. */
export const receiptView = (receipt: LiveReceipt) => ({
	number: receipt.number,
	date: receipt.day,
	time: timeOf(receipt.createdAt),
	cashier: receipt.cashierName,
	method: receipt.method,
	lines: receipt.lines,
	discount: receipt.discount,
	refunded: receipt.refunded,
	cash: receipt.cash,
	card: receipt.card,
});

/** A promo code works when active, not expired and under its limit (0 is no limit). */
export const promoUsable = (promo: LivePromo, today = dayOf()) =>
	promo.active && (!promo.until || promo.until >= today) && (!promo.limit || promo.used < promo.limit);
