import { getDb } from '../firebase/firebase-app';
import { DEFAULT_SITE, dayOf, type Channel, type LiveOrder, type SaleLine, type SiteSettings } from '../sales/sales.model';

export interface PublicCategory {
	id: string;
	name: string;
	order: number;
}

export interface PublicItem {
	id: string;
	categoryId: string;
	name: string;
	description: string;
	price: number;
	available: boolean;
}

export interface PublicMenu {
	businessId: string;
	name: string;
	site: SiteSettings;
	categories: PublicCategory[];
	items: PublicItem[];
}

/**
 * Reads the public menu of a business by subdomain or id (CRM.md → Data model). Menus and
 * `subdomains/{sub}` are public in the rules, so guests need no account. Browser only.
 */
export async function loadPublicMenu(query: { subdomain?: string; businessId?: string }): Promise<PublicMenu | null> {
	const [db, fs] = await Promise.all([getDb(), import('firebase/firestore')]);
	let businessId = query.businessId ?? '';
	let name = '';

	if (!businessId && query.subdomain) {
		const claim = await fs.getDoc(fs.doc(db, 'subdomains', query.subdomain));
		if (!claim.exists()) return null;

		businessId = claim.data()['businessId'] as string;
		name = claim.data()['name'] as string;
	}

	if (!businessId) return null;

	const [categories, items, site] = await Promise.all([
		fs.getDocs(fs.collection(db, 'businesses', businessId, 'menuCategories')),
		fs.getDocs(fs.collection(db, 'businesses', businessId, 'menuItems')),
		fs.getDoc(fs.doc(db, 'businesses', businessId, 'public', 'site')),
	]);
	const settings = { ...DEFAULT_SITE, ...(site.data() as Partial<SiteSettings> | undefined) };

	return {
		businessId,
		name: name || settings.name,
		site: settings,
		categories: categories.docs
			.map((doc) => ({ id: doc.id, name: doc.data()['name'] as string, order: (doc.data()['order'] as number) ?? 0 }))
			.sort((a, b) => a.order - b.order),
		items: items.docs.map((doc) => ({
			id: doc.id,
			categoryId: doc.data()['categoryId'] as string,
			name: doc.data()['name'] as string,
			description: (doc.data()['description'] as string) ?? '',
			price: doc.data()['price'] as number,
			available: doc.data()['available'] !== false,
		})),
	};
}

export interface GuestOrder {
	channel: Extract<Channel, 'table' | 'pickup'>;
	table?: string;
	pickupIn?: number;
	guestName?: string;
	lines: SaleLine[];
	total: number;
}

/**
 * Places a QR menu order as the signed-in (usually anonymous) guest (G-03, G-05). The rules accept
 * only these fields, unpaid, and only for a channel the business switched on. Returns the order id
 * and number. Needs the network: the number comes from a transaction on `counters/{day}`.
 */
export async function placeGuestOrder(businessId: string, uid: string, order: GuestOrder) {
	const [db, fs] = await Promise.all([getDb(), import('firebase/firestore')]);
	const counter = fs.doc(db, 'businesses', businessId, 'counters', dayOf());
	const ref = fs.doc(fs.collection(db, 'businesses', businessId, 'orders'));
	const now = Date.now();

	const number = await fs.runTransaction(db, async (tx) => {
		const snapshot = await tx.get(counter);
		const next = ((snapshot.data()?.['next'] as number) ?? 0) + 1;
		if (snapshot.exists()) tx.update(counter, { next });
		else tx.set(counter, { next });
		tx.set(ref, {
			number: next,
			channel: order.channel,
			...(order.table ? { table: order.table } : {}),
			...(order.pickupIn ? { pickupIn: order.pickupIn } : {}),
			...(order.guestName ? { guestName: order.guestName } : {}),
			status: 'new',
			lines: order.lines,
			total: order.total,
			paid: false,
			source: 'guest',
			createdBy: uid,
			createdAt: now,
			day: dayOf(now),
		});
		return next;
	});

	return { id: ref.id, number };
}

/** Follows the status of the guest's own order. Returns the unsubscribe function. */
export async function watchGuestOrder(businessId: string, orderId: string, next: (order: LiveOrder | null) => void) {
	const [db, fs] = await Promise.all([getDb(), import('firebase/firestore')]);
	return fs.onSnapshot(
		fs.doc(db, 'businesses', businessId, 'orders', orderId),
		(snapshot) => next(snapshot.exists() ? ({ ...snapshot.data(), id: snapshot.id } as LiveOrder) : null),
		() => next(null),
	);
}
