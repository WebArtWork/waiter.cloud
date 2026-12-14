import { Service, signal } from '@angular/core';
import { getDb } from '../firebase/firebase-app';

export interface BusinessProfile {
	name: string;
	legalName: string;
	taxId: string;
	taxGroup: string;
	address: string;
	subdomain: string;
}

const EMPTY: BusinessProfile = { name: '', legalName: '', taxId: '', taxGroup: '3', address: '', subdomain: '' };

/**
 * Name and legal details of the live business for receipts and reports: `businesses/{id}` plus the
 * address of its first location. Loaded once per business. Browser only.
 */
@Service()
export class BusinessProfileService {
	readonly profile = signal<BusinessProfile>(EMPTY);
	private _loaded = '';

	async load(businessId: string) {
		if (this._loaded === businessId) return;
		this._loaded = businessId;

		try {
			const [db, fs] = await Promise.all([getDb(), import('firebase/firestore')]);
			const [business, locations] = await Promise.all([
				fs.getDoc(fs.doc(db, 'businesses', businessId)),
				fs.getDocs(fs.query(fs.collection(db, 'businesses', businessId, 'locations'), fs.limit(1))),
			]);
			const data = business.data() ?? {};

			this.profile.set({
				name: (data['name'] as string) ?? '',
				legalName: (data['legalName'] as string) || (data['name'] as string) || '',
				taxId: (data['taxId'] as string) ?? '',
				taxGroup: (data['taxGroup'] as string) ?? '3',
				address: (locations.docs[0]?.data()['address'] as string) ?? '',
				subdomain: (data['subdomain'] as string) ?? '',
			});
		} catch {
			this._loaded = '';
		}
	}
}
