import { Component, computed, signal } from '@angular/core';
import { TranslateDirective } from '@wawjs/ngx-translate';
import { GIFT_CARDS, GUESTS, PROMO_CODES, REVIEWS } from '../../../feature/demo/demo-data';
import { CrmShellComponent } from '../../../layouts/crm-shell/crm-shell.component';
import { inputValue, money } from '../../../shared/format';
import { tr } from '../../../shared/i18n';

type Tab = 'guests' | 'loyalty' | 'promo' | 'reviews';

/** Demo guests (C-01..C-06): guest list, stamp card and points, promo codes, gift cards, reviews. */
@Component({
	imports: [CrmShellComponent, TranslateDirective],
	templateUrl: './guests.component.html',
	host: { ngSkipHydration: 'true' },
})
export class GuestsComponent {
	protected readonly money = money;
	protected readonly inputValue = inputValue;
	protected readonly tabs: { key: Tab; label: string }[] = [
		{ key: 'guests', label: tr('Guests') },
		{ key: 'loyalty', label: tr('Loyalty') },
		{ key: 'promo', label: tr('Promo codes and gift cards') },
		{ key: 'reviews', label: tr('Reviews') },
	];
	protected readonly tab = signal<Tab>('guests');
	protected readonly query = signal('');
	protected readonly guests = computed(() => {
		const query = this.query().trim().toLowerCase();
		return GUESTS.filter(
			(guest) => !query || guest.name.toLowerCase().includes(query) || guest.phone.replace(/\D/g, '').includes(query.replace(/\D/g, '') || '#'),
		);
	});
	protected readonly promos = PROMO_CODES;
	protected readonly giftCards = GIFT_CARDS;
	protected readonly reviews = REVIEWS;
	protected readonly stamps = [1, 2, 3, 4, 5, 6];
	protected readonly rating =
		Math.round((REVIEWS.reduce((total, review) => total + review.rating, 0) / REVIEWS.length) * 10) / 10;
}
