import { Service, inject, signal } from '@angular/core';
import { AuthService } from '../auth/auth.service';
import { getDb } from '../firebase/firebase-app';
import { SessionService } from '../session/session.service';
import {
	dayOf,
	lineSum,
	POINTS_SHARE,
	recipeUsage,
	round2,
	usageCost,
	type Channel,
	type LiveGuest,
	type LiveIngredient,
	type LiveMenuItem,
	type LiveReceipt,
	type PayMethod,
	type SaleLine,
} from './sales.model';

type Firestore = typeof import('firebase/firestore');

export interface Checkout {
	lines: SaleLine[];
	method: PayMethod;
	/** Cash part for split payments; ignored otherwise. */
	cashPart: number;
	discount: number;
	shiftId: string;
	channel: Channel;
	table?: string;
	/** Pay an existing order (a guest order from the QR menu) instead of creating one. */
	orderId?: string;
	orderNumber?: number;
	guest?: LiveGuest | null;
	/** New guest to create when the phone is not in the base yet. */
	newGuest?: { name: string; phone: string } | null;
	rewardGiven: boolean;
	pointsUsed: number;
	promo?: { id: string; code: string } | null;
	menu: Map<string, LiveMenuItem>;
	ingredients: Map<string, LiveIngredient>;
}

const NUMBER_TIMEOUT = 4000;

/**
 * Writes sales to Firestore (P-01, P-03, I-02, C-02..C-04): one batch per payment with the order,
 * the receipt, the stock write-off from recipes, loyalty and the promo code counter. Batches are
 * not awaited, so the till keeps working offline: the persistent cache shows the sale at once and
 * syncs it later.
 */
@Service()
export class SalesService {
	private readonly _auth = inject(AuthService);
	private readonly _session = inject(SessionService);

	/** Last sync error of a sale written in the background. */
	readonly error = signal('');

	/**
	 * Next order number of the day from `counters/{day}`. Needs the network; offline the number is
	 * taken from the clock (3 digits) so the barista still has something to call out.
	 */
	async nextNumber(businessId: string): Promise<number> {
		const [db, fs] = await Promise.all([getDb(), import('firebase/firestore')]);
		const ref = fs.doc(db, 'businesses', businessId, 'counters', dayOf());
		const transaction = fs.runTransaction(db, async (tx) => {
			const snapshot = await tx.get(ref);
			const next = ((snapshot.data()?.['next'] as number) ?? 0) + 1;
			if (snapshot.exists()) tx.update(ref, { next });
			else tx.set(ref, { next });
			return next;
		});
		const fallback = new Promise<number>((resolve) =>
			setTimeout(() => resolve(900 + (Math.floor(Date.now() / 1000) % 100)), NUMBER_TIMEOUT),
		);

		return Promise.race([transaction, fallback]).catch(() => 900 + (Math.floor(Date.now() / 1000) % 100));
	}

	async checkout(data: Checkout): Promise<LiveReceipt> {
		const businessId = this._session.businessId()!;
		const user = this._auth.member();
		const [db, fs] = await Promise.all([getDb(), import('firebase/firestore')]);
		const now = Date.now();
		const day = dayOf(now);
		const subtotal = round2(lineSum(data.lines));
		const discount = round2(Math.min(subtotal, data.discount));
		const total = round2(subtotal - discount);
		const cash = data.method === 'cash' ? total : data.method === 'split' ? round2(Math.min(total, data.cashPart)) : 0;
		const usage = recipeUsage(data.lines, data.menu);
		const number = data.orderNumber ?? (await this.nextNumber(businessId));

		const path = (name: string, id?: string) =>
			id ? fs.doc(db, 'businesses', businessId, name, id) : fs.doc(fs.collection(db, 'businesses', businessId, name));
		const orderRef = data.orderId ? path('orders', data.orderId) : path('orders');
		const receiptRef = path('receipts');
		const batch = fs.writeBatch(db);

		const guestId = this._guest(fs, batch, path, data, total, day);
		const receipt: Omit<LiveReceipt, 'id'> = {
			number: String(number).padStart(4, '0'),
			orderId: orderRef.id,
			shiftId: data.shiftId,
			channel: data.channel,
			createdAt: now,
			day,
			cashier: user?.uid ?? '',
			cashierName: user?.displayName ?? user?.email ?? '',
			method: data.method,
			cash,
			card: round2(total - cash),
			lines: data.lines,
			subtotal,
			discount,
			total,
			cost: usageCost(usage, data.ingredients),
			refunded: false,
			fiscal: null,
			...(guestId ? { guestId } : {}),
			...(data.promo ? { promo: data.promo.code } : {}),
		};

		batch.set(receiptRef, receipt);

		if (data.orderId) {
			batch.update(orderRef, { paid: true, receiptId: receiptRef.id, total, lines: data.lines });
		} else {
			batch.set(orderRef, {
				number,
				channel: data.channel,
				...(data.table ? { table: data.table } : {}),
				status: 'new',
				lines: data.lines,
				total,
				paid: true,
				receiptId: receiptRef.id,
				source: 'staff',
				createdBy: user?.uid ?? '',
				createdAt: now,
				day,
			});
		}

		for (const [ingredientId, amount] of usage) {
			if (data.ingredients.has(ingredientId)) {
				batch.update(path('ingredients', ingredientId), { level: fs.increment(-round2(amount)) });
			}
		}

		if (data.promo) batch.update(path('promoCodes', data.promo.id), { used: fs.increment(1) });

		batch.commit().catch(() => this.error.set('A sale could not be saved. Check the connection and your access.'));

		return { ...receipt, id: receiptRef.id };
	}

	/** Refund with a reason (P-06): marks the receipt; cash refunds leave the open shift's till. */
	async refund(receiptId: string, reason: string, shiftId: string) {
		const businessId = this._session.businessId()!;
		const user = this._auth.member();
		const [db, fs] = await Promise.all([getDb(), import('firebase/firestore')]);

		fs.updateDoc(fs.doc(db, 'businesses', businessId, 'receipts', receiptId), {
			refunded: true,
			refund: {
				at: Date.now(),
				by: user?.uid ?? '',
				byName: user?.displayName ?? user?.email ?? '',
				reason,
				shiftId,
			},
		}).catch(() => this.error.set('The refund could not be saved. Check the connection and your access.'));
	}

	/** Loyalty: visit, spend, stamps (reset when the reward is given) and points. */
	private _guest(
		fs: Firestore,
		batch: import('firebase/firestore').WriteBatch,
		path: (name: string, id?: string) => import('firebase/firestore').DocumentReference,
		data: Checkout,
		total: number,
		day: string,
	): string | null {
		const earned = round2(total * POINTS_SHARE);

		if (data.guest) {
			const guest = data.guest;
			batch.update(path('guests', guest.id), {
				visits: fs.increment(1),
				spent: fs.increment(total),
				stamps: data.rewardGiven ? 0 : fs.increment(1),
				points: round2(Math.max(0, guest.points - data.pointsUsed) + earned),
				lastVisit: day,
			});
			return guest.id;
		}

		if (data.newGuest?.phone) {
			const ref = path('guests');
			batch.set(ref, {
				name: data.newGuest.name,
				phone: data.newGuest.phone,
				visits: 1,
				spent: total,
				stamps: 1,
				points: earned,
				lastVisit: day,
				createdAt: Date.now(),
			});
			return ref.id;
		}

		return null;
	}
}
