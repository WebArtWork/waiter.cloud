import { signal } from '@angular/core';
import type { DocumentData } from 'firebase/firestore';
import { getDb } from './firebase-app';

export interface LiveDoc {
	id: string;
}

type NewDoc<T> = Omit<T, 'id'>;

type Firestore = typeof import('firebase/firestore');

/** Query constraints for `watch()`, for example `(fs) => [fs.where('day', '>=', from)]`. */
export type Constraints = (fs: Firestore) => import('firebase/firestore').QueryConstraint[];

/**
 * Live list plus create, update and delete for one subcollection of a business:
 * `businesses/{businessId}/{name}`. Browser only; call `watch()` from a live page.
 */
export class BusinessCollection<T extends LiveDoc> {
	readonly items = signal<T[]>([]);
	readonly loading = signal(true);
	readonly error = signal('');

	private _stop?: () => void;
	private _businessId = '';
	private _key = '';
	private _run = 0;

	constructor(
		private readonly _name: string,
		private readonly _sort: (a: T, b: T) => number = () => 0,
	) {}

	/** Live list; `key` names the query, so a new key with new constraints re-subscribes. */
	async watch(businessId: string, constraints?: Constraints, key = '') {
		if (this._businessId === businessId && this._key === key) return;

		this.stop();
		this._businessId = businessId;
		this._key = key;
		const run = ++this._run;
		this.loading.set(true);
		this.error.set('');

		try {
			const [db, fs] = await Promise.all([getDb(), import('firebase/firestore')]);

			const collection = fs.collection(db, 'businesses', businessId, this._name);
			if (run !== this._run) return;

			this._stop = fs.onSnapshot(
				constraints ? fs.query(collection, ...constraints(fs)) : collection,
				(snapshot) => {
					this.items.set(
						snapshot.docs
							.map((doc) => ({ ...doc.data(), id: doc.id }) as unknown as T)
							.sort(this._sort),
					);
					this.loading.set(false);
				},
				() => this._fail('Could not load data.'),
			);
		} catch {
			this._fail('Could not load data.');
		}
	}

	stop() {
		this._run++;
		this._stop?.();
		this._stop = undefined;
		this._businessId = '';
		this._key = '';
	}

	add(data: NewDoc<T>) {
		return this._write(async (db, fs) => {
			await fs.addDoc(fs.collection(db, 'businesses', this._businessId, this._name), {
				...(data as DocumentData),
				createdAt: Date.now(),
			});
		});
	}

	set(id: string, data: NewDoc<T>) {
		return this._write((db, fs) =>
			fs.setDoc(fs.doc(db, 'businesses', this._businessId, this._name, id), data as DocumentData),
		);
	}

	update(id: string, patch: Partial<NewDoc<T>>) {
		return this._write((db, fs) =>
			fs.updateDoc(
				fs.doc(db, 'businesses', this._businessId, this._name, id),
				patch as DocumentData,
			),
		);
	}

	remove(id: string) {
		return this._write((db, fs) =>
			fs.deleteDoc(fs.doc(db, 'businesses', this._businessId, this._name, id)),
		);
	}

	private async _write(
		action: (
			db: Awaited<ReturnType<typeof getDb>>,
			fs: typeof import('firebase/firestore'),
		) => Promise<unknown>,
	) {
		this.error.set('');

		try {
			const [db, fs] = await Promise.all([getDb(), import('firebase/firestore')]);
			await action(db, fs);
			return true;
		} catch {
			this.error.set('Could not save changes. Please try again.');
			return false;
		}
	}

	private _fail(message: string) {
		this.error.set(message);
		this.loading.set(false);
	}
}
