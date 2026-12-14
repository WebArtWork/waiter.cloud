import { getDb } from '../firebase/firebase-app';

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

	const [categories, items] = await Promise.all([
		fs.getDocs(fs.collection(db, 'businesses', businessId, 'menuCategories')),
		fs.getDocs(fs.collection(db, 'businesses', businessId, 'menuItems')),
	]);

	return {
		businessId,
		name,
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
