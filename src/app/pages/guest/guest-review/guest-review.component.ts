import { isPlatformBrowser } from '@angular/common';
import { Component, computed, effect, inject, PLATFORM_ID, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { TranslateDirective } from '@wawjs/ngx-translate';
import { AuthService } from '../../../feature/auth/auth.service';
import { getDb } from '../../../feature/firebase/firebase-app';
import { DEMO_BUSINESS } from '../../../feature/session/session.service';
import { inputValue } from '../../../shared/format';

/**
 * Guest review (C-06): 4 or 5 stars invites the guest to post on Google Maps; 1 to 3 stars stays
 * private for the manager. With `?s=<subdomain>` or `?b=<businessId>` the review is saved to that
 * business (anonymous guest); without one it is the demo and nothing is sent. Telegram alerts for
 * low ratings wait on it.webart.work (CRM.md → Server API).
 */
@Component({
	imports: [RouterLink, TranslateDirective],
	templateUrl: './guest-review.component.html',
	host: { ngSkipHydration: 'true' },
})
export class GuestReviewComponent {
	private readonly _browser = isPlatformBrowser(inject(PLATFORM_ID));
	private readonly _auth = inject(AuthService);
	private readonly _query = toSignal(inject(ActivatedRoute).queryParamMap);

	protected readonly subdomain = computed(() => this._query()?.get('s') ?? '');
	protected readonly businessParam = computed(() => this._query()?.get('b') ?? '');
	protected readonly name = signal(DEMO_BUSINESS.name);
	protected readonly businessId = signal('');
	protected readonly inputValue = inputValue;
	protected readonly stars = [1, 2, 3, 4, 5];
	protected readonly rating = signal(0);
	protected readonly text = signal('');
	protected readonly sent = signal(false);
	protected readonly sending = signal(false);
	protected readonly error = signal('');

	constructor() {
		effect(() => {
			const subdomain = this.subdomain();
			const businessId = this.businessParam();
			if (this._browser && (subdomain || businessId)) void this._resolve(subdomain, businessId);
		});
	}

	protected async send() {
		if (!this.rating() || this.sending()) return;

		const businessId = this.businessId();
		if (!businessId) {
			this.sent.set(true);
			return;
		}

		this.sending.set(true);
		this.error.set('');
		try {
			const user = await this._auth.ensureUser();
			const [db, fs] = await Promise.all([getDb(), import('firebase/firestore')]);
			await fs.addDoc(fs.collection(db, 'businesses', businessId, 'reviews'), {
				rating: this.rating(),
				text: this.text().trim().slice(0, 1000),
				createdAt: Date.now(),
				createdBy: user.uid,
			});
			this.sent.set(true);
		} catch {
			this.error.set('Could not send the review. Please try again.');
		} finally {
			this.sending.set(false);
		}
	}

	private async _resolve(subdomain: string, businessId: string) {
		try {
			const [db, fs] = await Promise.all([getDb(), import('firebase/firestore')]);
			let id = businessId;
			if (!id) {
				const claim = await fs.getDoc(fs.doc(db, 'subdomains', subdomain));
				if (!claim.exists()) return;
				id = claim.data()['businessId'] as string;
				this.name.set((claim.data()['name'] as string) || this.name());
			}
			const site = await fs.getDoc(fs.doc(db, 'businesses', id, 'public', 'site'));
			if (site.exists()) {
				this.businessId.set(id);
				this.name.set((site.data()['name'] as string) || this.name());
			}
		} catch {
			/* stays a demo review */
		}
	}
}
