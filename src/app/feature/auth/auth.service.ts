import { isPlatformBrowser } from '@angular/common';
import { PLATFORM_ID, Service, computed, inject, signal } from '@angular/core';
import type { Auth, User } from 'firebase/auth';
import { getFirebaseApp } from '../firebase/firebase-app';

/**
 * Firebase Authentication with the providers enabled in the `waiter-cloud` project: Google for
 * owners and staff, anonymous for guests who order from a QR menu without signing in. Signing in
 * with Google from an anonymous session links the accounts, so the guest keeps the same uid.
 */
@Service()
export class AuthService {
	private readonly _platformId = inject(PLATFORM_ID);

	readonly user = signal<User | null>(null);
	/** Bumped when the signed-in user changes in place (anonymous account upgraded to Google). */
	private readonly _upgrades = signal(0);
	/** The signed-in user unless they are an anonymous guest. */
	readonly member = computed(() => {
		this._upgrades();
		const user = this.user();

		return user && !user.isAnonymous ? user : null;
	});
	readonly ready = signal(false);
	readonly error = signal('');
	readonly busy = signal(false);

	private _auth?: Auth;
	private _resolveReady!: () => void;
	private readonly _ready = new Promise<void>((resolve) => (this._resolveReady = resolve));

	constructor() {
		if (isPlatformBrowser(this._platformId)) {
			void this._start();
		}
	}

	/** Resolves once Firebase has reported the stored session (or its absence). */
	whenReady() {
		return this._ready;
	}

	/** Gives a guest an anonymous account without asking them for anything. */
	async ensureUser() {
		await this._ready;

		if (!this._auth!.currentUser) {
			const { signInAnonymously } = await import('firebase/auth');
			await signInAnonymously(this._auth!);
		}

		return this._auth!.currentUser!;
	}

	async signInWithGoogle() {
		this.error.set('');
		this.busy.set(true);

		try {
			await this._ready;
			const { GoogleAuthProvider, linkWithPopup, signInWithCredential, signInWithPopup } =
				await import('firebase/auth');
			const provider = new GoogleAuthProvider();
			const current = this._auth!.currentUser;

			if (!current?.isAnonymous) {
				await signInWithPopup(this._auth!, provider);

				return true;
			}

			try {
				await linkWithPopup(current, provider);
				this._upgrades.update((count) => count + 1);
			} catch (error) {
				const credential = GoogleAuthProvider.credentialFromError(
					error as Parameters<typeof GoogleAuthProvider.credentialFromError>[0],
				);

				if ((error as { code?: string }).code !== 'auth/credential-already-in-use' || !credential) {
					throw error;
				}

				await signInWithCredential(this._auth!, credential);
			}

			return true;
		} catch (error) {
			const code = (error as { code?: string }).code;

			if (code !== 'auth/popup-closed-by-user' && code !== 'auth/cancelled-popup-request') {
				this.error.set('Sign in failed. Please try again.');
			}

			return false;
		} finally {
			this.busy.set(false);
		}
	}

	async signOut() {
		await this._ready;
		const { signOut } = await import('firebase/auth');
		await signOut(this._auth!);
	}

	private async _start() {
		const [app, { getAuth, onAuthStateChanged }] = await Promise.all([
			getFirebaseApp(),
			import('firebase/auth'),
		]);

		this._auth = getAuth(app);

		onAuthStateChanged(this._auth, (user) => {
			this.user.set(user);
			this.ready.set(true);
			this._resolveReady();
		});
	}
}
