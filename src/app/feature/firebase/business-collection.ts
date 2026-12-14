import { signal } from '@angular/core';
import type { DocumentData } from 'firebase/firestore';
import { getDb } from './firebase-app';

export interface LiveDoc {
	id: string;
}

type NewDoc<T> = Omit<T, 'id'>;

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

	constructor(
		private readonly _name: string,
		private readonly _sort: (a: T, b: T) => number = () => 0,
	) {}

	async watch(businessId: string) {
		if (this._businessId === businessId && this._stop) return;

		this.stop();
		this._businessId = businessId;
		this.loading.set(true);
		this.error.set('');

		try {
			const [db, fs] = await Promise.all([getDb(), import('firebase/firestore')]);

			this._stop = fs.onSnapshot(
				fs.collection(db, 'businesses', businessId, this._name),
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
		this._stop?.();
		this._stop = undefined;
		this._businessId = '';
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
