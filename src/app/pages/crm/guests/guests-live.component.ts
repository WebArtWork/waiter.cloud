import { DatePipe, isPlatformBrowser } from '@angular/common';
import { Component, computed, DestroyRef, effect, inject, PLATFORM_ID, signal } from '@angular/core';
import { form, FormField, max, min, required } from '@angular/forms/signals';
import { TranslateDirective } from '@wawjs/ngx-translate';
import { BusinessCollection, type LiveDoc } from '../../../feature/firebase/business-collection';
import {
	phoneDigits,
	POINTS_SHARE,
	promoUsable,
	STAMPS_FOR_REWARD,
	type LiveGuest,
	type LivePromo,
} from '../../../feature/sales/sales.model';
import { SessionService } from '../../../feature/session/session.service';
import { CrmShellComponent } from '../../../layouts/crm-shell/crm-shell.component';
import { inputValue, money } from '../../../shared/format';
import { tr } from '../../../shared/i18n';

type Tab = 'guests' | 'loyalty' | 'promo' | 'reviews';

interface Review extends LiveDoc {
	rating: number;
	text: string;
	createdAt: number;
}

interface PromoForm {
	code: string;
	percent: number;
	amount: number;
	until: string;
	limit: number;
}

/**
 * Live guests (C-01..C-04, C-06): the guest base the till builds by phone, the loyalty rules,
 * promo codes the till accepts, and reviews from the review page.
 */
@Component({
	imports: [CrmShellComponent, TranslateDirective, FormField, DatePipe],
	templateUrl: './guests-live.component.html',
	host: { ngSkipHydration: 'true' },
})
export class GuestsLiveComponent {
	private readonly _session = inject(SessionService);

	protected readonly money = money;
	protected readonly inputValue = inputValue;
	protected readonly promoUsable = promoUsable;
	protected readonly stampsForReward = STAMPS_FOR_REWARD;
	protected readonly pointsPercent = POINTS_SHARE * 100;
	protected readonly stamps = Array.from({ length: STAMPS_FOR_REWARD }, (_value, index) => index + 1);
	protected readonly tabs: { key: Tab; label: string }[] = [
		{ key: 'guests', label: tr('Guests') },
		{ key: 'loyalty', label: tr('Loyalty') },
		{ key: 'promo', label: tr('Promo codes') },
		{ key: 'reviews', label: tr('Reviews') },
	];

	protected readonly guestList = new BusinessCollection<LiveGuest>('guests', (a, b) => b.lastVisit.localeCompare(a.lastVisit));
	protected readonly promos = new BusinessCollection<LivePromo>('promoCodes', (a, b) => a.code.localeCompare(b.code));
	protected readonly reviews = new BusinessCollection<Review>('reviews', (a, b) => b.createdAt - a.createdAt);

	protected readonly tab = signal<Tab>('guests');
	protected readonly query = signal('');
	protected readonly guests = computed(() => {
		const query = this.query().trim().toLowerCase();
		const digits = phoneDigits(query);
		return this.guestList
			.items()
			.filter((guest) => !query || guest.name.toLowerCase().includes(query) || (!!digits && phoneDigits(guest.phone).includes(digits)));
	});
	protected readonly rating = computed(() => {
		const list = this.reviews.items();
		return list.length ? Math.round((list.reduce((total, review) => total + review.rating, 0) / list.length) * 10) / 10 : 0;
	});

	protected readonly promoModel = signal<PromoForm>({ code: '', percent: 10, amount: 0, until: '', limit: 0 });
	protected readonly promoForm = form(this.promoModel, (path) => {
		required(path.code);
		min(path.percent, 0);
		max(path.percent, 100);
		min(path.amount, 0);
		min(path.limit, 0);
	});

	constructor() {
		const browser = isPlatformBrowser(inject(PLATFORM_ID));
		effect(() => {
			const businessId = this._session.businessId();
			if (!browser || !businessId) return;

			void this.guestList.watch(businessId);
			void this.promos.watch(businessId);
			void this.reviews.watch(businessId, (fs) => [fs.orderBy('createdAt', 'desc'), fs.limit(50)], 'recent');
		});
		inject(DestroyRef).onDestroy(() => [this.guestList, this.promos, this.reviews].forEach((list) => list.stop()));
	}

	protected addPromo() {
		if (this.promoForm().invalid()) return;

		const value = this.promoModel();
		const code = value.code.trim().toUpperCase().replace(/\s+/g, '');
		if (!code) return;

		void this.promos.set(code, {
			code,
			percent: value.amount ? 0 : Number(value.percent),
			amount: Number(value.amount),
			until: value.until,
			limit: Number(value.limit),
			used: 0,
			active: true,
		});
		this.promoModel.set({ code: '', percent: 10, amount: 0, until: '', limit: 0 });
	}

	protected togglePromo(promo: LivePromo) {
		void this.promos.update(promo.id, { active: !promo.active });
	}

	protected removePromo(promo: LivePromo) {
		void this.promos.remove(promo.id);
	}

	protected stars(rating: number) {
		return '★'.repeat(rating) + '☆'.repeat(5 - rating);
	}
}
