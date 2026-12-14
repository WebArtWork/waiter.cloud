import { Service, inject, signal } from '@angular/core';
import type { User } from 'firebase/auth';
import type { Role } from '../../shared/role';
import { AuthService } from '../auth/auth.service';
import { getDb } from '../firebase/firebase-app';
import { SessionService } from '../session/session.service';

export interface Membership {
	businessId: string;
	businessName: string;
	role: Role;
}

export interface NewBusiness {
	name: string;
	subdomain: string;
	legalType: 'fop' | 'llc';
	taxId: string;
	address: string;
}

/**
 * Businesses of the signed-in account (CRM.md → Data model): memberships come from a collection
 * group query on `members` by uid; pending invites addressed to the account's email are accepted on
 * sign in. Creating a business writes the business, the owner membership, the subdomain claim and
 * the first location in one batch.
 */
@Service()
export class BusinessService {
	private readonly _auth = inject(AuthService);
	private readonly _session = inject(SessionService);

	readonly memberships = signal<Membership[]>([]);
	readonly error = signal('');

	async load(user: User): Promise<Membership[]> {
		const [db, fs] = await Promise.all([getDb(), import('firebase/firestore')]);

		await this._acceptInvites(user).catch(() => undefined);

		const snapshot = await fs.getDocs(
			fs.query(fs.collectionGroup(db, 'members'), fs.where('uid', '==', user.uid)),
		);
		const memberships = snapshot.docs.map((doc) => ({
			businessId: doc.ref.parent.parent!.id,
			businessName: (doc.data()['businessName'] as string) || doc.ref.parent.parent!.id,
			role: doc.data()['role'] as Role,
		}));

		this.memberships.set(memberships);
		return memberships;
	}

	select(membership: Membership) {
		this._session.startLive(membership);
	}

	async isSubdomainFree(subdomain: string) {
		const [db, fs] = await Promise.all([getDb(), import('firebase/firestore')]);
		return !(await fs.getDoc(fs.doc(db, 'subdomains', subdomain))).exists();
	}

	async create(data: NewBusiness): Promise<Membership | null> {
		this.error.set('');
		const user = this._auth.member();

		if (!user) {
			this.error.set('Sign in with Google first.');
			return null;
		}

		try {
			const [db, fs] = await Promise.all([getDb(), import('firebase/firestore')]);

			if (!(await this.isSubdomainFree(data.subdomain))) {
				this.error.set('This address is taken. Try another one.');
				return null;
			}

			const business = fs.doc(fs.collection(db, 'businesses'));
			const batch = fs.writeBatch(db);
			const now = Date.now();

			batch.set(business, {
				name: data.name,
				subdomain: data.subdomain,
				legalType: data.legalType,
				taxId: data.taxId,
				ownerUid: user.uid,
				plan: 'pro',
				createdAt: now,
			});
			batch.set(fs.doc(db, 'businesses', business.id, 'members', user.uid), {
				uid: user.uid,
				role: 'owner',
				name: user.displayName ?? '',
				email: user.email ?? '',
				businessName: data.name,
				createdAt: now,
			});
			batch.set(fs.doc(db, 'subdomains', data.subdomain), {
				businessId: business.id,
				name: data.name,
			});
			batch.set(fs.doc(fs.collection(db, 'businesses', business.id, 'locations')), {
				name: data.name,
				address: data.address,
				hours: '08:00–20:00',
				tables: 6,
				createdAt: now,
			});
			await batch.commit();

			const membership: Membership = {
				businessId: business.id,
				businessName: data.name,
				role: 'owner',
			};
			this.memberships.update((list) => [...list, membership]);
			this.select(membership);

			return membership;
		} catch {
			this.error.set('Could not create the business. Please try again.');
			return null;
		}
	}

	private async _acceptInvites(user: User) {
		if (!user.email) return;

		const [db, fs] = await Promise.all([getDb(), import('firebase/firestore')]);
		const invites = await fs.getDocs(
			fs.query(fs.collectionGroup(db, 'invites'), fs.where('email', '==', user.email.toLowerCase())),
		);

		for (const invite of invites.docs) {
			const businessId = invite.ref.parent.parent!.id;
			const batch = fs.writeBatch(db);

			batch.set(fs.doc(db, 'businesses', businessId, 'members', user.uid), {
				uid: user.uid,
				role: invite.data()['role'],
				name: user.displayName ?? '',
				email: user.email.toLowerCase(),
				businessName: invite.data()['businessName'] ?? '',
				invite: invite.id,
				createdAt: Date.now(),
			});
			batch.delete(invite.ref);
			await batch.commit();
		}
	}
}
