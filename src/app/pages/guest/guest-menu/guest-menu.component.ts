import { isPlatformBrowser } from '@angular/common';
import { Component, computed, DestroyRef, effect, inject, PLATFORM_ID, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { LanguageService, TranslateDirective, TranslateService } from '@wawjs/ngx-translate';
import { CATEGORIES, MENU } from '../../../feature/demo/demo-data';
import { AuthService } from '../../../feature/auth/auth.service';
import {
	loadPublicMenu,
	placeGuestOrder,
	watchGuestOrder,
	type PublicCategory,
	type PublicItem,
} from '../../../feature/business/public-menu';
import { DEFAULT_SITE, type LiveOrder, type SiteSettings } from '../../../feature/sales/sales.model';
import { DEMO_BUSINESS } from '../../../feature/session/session.service';
import { inputValue, money, sum } from '../../../shared/format';

interface Line {
	item: PublicItem;
	qty: number;
}

/**
 * Guest menu (G-01..G-04): opened from a table QR (`?t=4`), a link, or the business subdomain
 * (`?s=beanthere`, set by the app root on `beanthere.waiter.cloud`). Without a business it shows
 * the demo coffee shop. Live businesses show their real menu and take orders on the channels they
 * switched on (table, pickup) as an anonymous guest; payment is at the counter until Monobank is
 * connected through it.webart.work (CRM.md → Server API).
 */
@Component({
	imports: [RouterLink, TranslateDirective],
	templateUrl: './guest-menu.component.html',
	host: { ngSkipHydration: 'true' },
})
export class GuestMenuComponent {
	private readonly _browser = isPlatformBrowser(inject(PLATFORM_ID));
	private readonly _query = toSignal(inject(ActivatedRoute).queryParamMap);
	private readonly _translate = inject(TranslateService);
	private readonly _language = inject(LanguageService);
	private readonly _auth = inject(AuthService);
	private _stopOrder?: () => void;

	protected readonly money = money;
	protected readonly inputValue = inputValue;
	protected readonly table = computed(() => this._query()?.get('t') ?? '');
	protected readonly subdomain = computed(() => this._query()?.get('s') ?? '');
	protected readonly businessId = computed(() => this._query()?.get('b') ?? '');

	protected readonly name = signal(DEMO_BUSINESS.name);
	protected readonly live = signal(false);
	protected readonly liveId = signal('');
	protected readonly site = signal<SiteSettings>(DEFAULT_SITE);
	/** Live business: can the guest send an order on the chosen channel? */
	protected readonly canOrder = computed(() => !this.live() || this.site().channels[this.mode()]);
	protected readonly anyChannel = computed(() => !this.live() || this.site().channels.table || this.site().channels.pickup);
	protected readonly sending = signal(false);
	protected readonly error = signal('');
	protected readonly order = signal<LiveOrder | null>(null);
	protected readonly tableInput = signal('');
	protected readonly loading = signal(false);
	protected readonly notFound = signal(false);
	protected readonly categories = signal<PublicCategory[]>(CATEGORIES.map((item, order) => ({ ...item, order })));
	protected readonly items = signal<PublicItem[]>(MENU);
	protected readonly category = signal('');
	protected readonly visible = computed(() => {
		const category = this.category() || this.categories()[0]?.id;
		return this.items().filter((item) => item.categoryId === category);
	});

	protected readonly cart = signal<Line[]>([]);
	protected readonly cartOpen = signal(false);
	protected readonly count = computed(() => sum(this.cart(), (line) => line.qty));
	protected readonly total = computed(() => sum(this.cart(), (line) => line.qty * line.item.price));
	protected readonly mode = signal<'pickup' | 'table'>('pickup');
	protected readonly pickupTime = signal('15');
	protected readonly guestName = signal('');
	protected readonly placed = signal<number | null>(null);
	protected readonly otherLanguage = computed(() => (this._language.language() === 'ua' ? 'English' : 'Українська'));

	constructor() {
		effect(() => {
			if (this.table()) this.mode.set('table');
		});
		effect(() => {
			const channels = this.site().channels;
			if (this.live() && !channels[this.mode()] && (channels.table || channels.pickup)) {
				this.mode.set(channels.pickup ? 'pickup' : 'table');
			}
		});
		inject(DestroyRef).onDestroy(() => this._stopOrder?.());
		effect(() => {
			const subdomain = this.subdomain();
			const businessId = this.businessId();
			if (this._browser && (subdomain || businessId)) void this._load(subdomain, businessId);
		});
	}

	protected add(item: PublicItem) {
		if (!item.available) return;
		this.cart.update((lines) =>
			lines.some((line) => line.item.id === item.id)
				? lines.map((line) => (line.item.id === item.id ? { ...line, qty: line.qty + 1 } : line))
				: [...lines, { item, qty: 1 }],
		);
	}

	protected change(line: Line, delta: number) {
		this.cart.update((lines) =>
			lines.map((entry) => (entry === line ? { ...entry, qty: entry.qty + delta } : entry)).filter((entry) => entry.qty > 0),
		);
	}

	protected async place() {
		if (!this.cart().length || !this.canOrder() || this.sending()) return;

		if (!this.live()) {
			this.placed.set(216 + Math.floor(Math.random() * 20));
			this.cart.set([]);
			this.cartOpen.set(false);
			return;
		}

		const table = (this.table() || this.tableInput()).trim();
		if (this.mode() === 'table' && !table) {
			this.error.set('Enter your table number.');
			return;
		}

		this.sending.set(true);
		this.error.set('');
		try {
			const user = await this._auth.ensureUser();
			const placed = await placeGuestOrder(this.liveId(), user.uid, {
				channel: this.mode(),
				...(this.mode() === 'table' ? { table } : { pickupIn: Number(this.pickupTime()) }),
				...(this.guestName().trim() ? { guestName: this.guestName().trim().slice(0, 60) } : {}),
				lines: this.cart().map((line) => ({
					itemId: line.item.id,
					categoryId: line.item.categoryId,
					name: line.item.name,
					qty: line.qty,
					price: line.item.price,
				})),
				total: this.total(),
			});
			this.placed.set(placed.number);
			this.cart.set([]);
			this.cartOpen.set(false);
			this._stopOrder?.();
			this._stopOrder = await watchGuestOrder(this.liveId(), placed.id, (order) => this.order.set(order));
		} catch {
			this.error.set('Could not send the order. Please try again or order at the counter.');
		} finally {
			this.sending.set(false);
		}
	}

	protected toggleLanguage() {
		void this._translate.setLanguage(this._language.language() === 'ua' ? 'en' : 'ua');
	}

	private async _load(subdomain: string, businessId: string) {
		this.loading.set(true);
		try {
			const menu = await loadPublicMenu({ subdomain: subdomain || undefined, businessId: businessId || undefined });
			if (!menu) {
				this.notFound.set(true);
				return;
			}
			this.live.set(true);
			this.liveId.set(menu.businessId);
			this.site.set(menu.site);
			this.name.set(menu.name || this.name());
			this.categories.set(menu.categories);
			this.items.set(menu.items);
			this.category.set('');
		} catch {
			this.notFound.set(true);
		} finally {
			this.loading.set(false);
		}
	}
}
