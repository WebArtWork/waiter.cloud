import { DOCUMENT, isPlatformBrowser } from '@angular/common';
import { Component, computed, DestroyRef, effect, inject, PLATFORM_ID, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { TranslateDirective } from '@wawjs/ngx-translate';
import { BusinessProfileService } from '../../../feature/business/business-profile.service';
import { BusinessCollection } from '../../../feature/firebase/business-collection';
import { getDb } from '../../../feature/firebase/firebase-app';
import {
	phoneDigits,
	promoUsable,
	receiptView,
	round2,
	STAMPS_FOR_REWARD,
	type Channel,
	type LiveCategory,
	type LiveGuest,
	type LiveIngredient,
	type LiveMenuItem,
	type LiveOrder,
	type LivePromo,
	type LiveReceipt,
	type LiveShift,
	type PayMethod,
	type SaleLine,
} from '../../../feature/sales/sales.model';
import { SalesService } from '../../../feature/sales/sales.service';
import { SessionService } from '../../../feature/session/session.service';
import { CrmShellComponent } from '../../../layouts/crm-shell/crm-shell.component';
import { inputNumber, inputValue, money, sum } from '../../../shared/format';
import { tr } from '../../../shared/i18n';
import { printArea } from '../../../shared/print';
import { ReceiptViewComponent } from '../../../shared/receipt-view/receipt-view.component';
import { canCurrent } from '../../../shared/role';

interface CartLine extends SaleLine {
	key: string;
}

/**
 * Live till (P-01, P-02, P-07, C-02..C-04): the real menu, cart, loyalty by phone, promo codes,
 * manual discount, cash with change, card or split, and a printable receipt. A sale needs an open
 * shift; it writes the order, the receipt, the stock write-off and loyalty in one batch
 * (SalesService). `?order=<id>` takes payment for an unpaid guest order from the QR menu.
 */
@Component({
	imports: [CrmShellComponent, TranslateDirective, ReceiptViewComponent, RouterLink],
	templateUrl: './pos-live.component.html',
	host: { ngSkipHydration: 'true' },
})
export class PosLiveComponent {
	private readonly _document = inject(DOCUMENT);
	private readonly _router = inject(Router);
	private readonly _session = inject(SessionService);
	private readonly _query = toSignal(inject(ActivatedRoute).queryParamMap);
	protected readonly sales = inject(SalesService);
	protected readonly business = inject(BusinessProfileService);

	protected readonly money = money;
	protected readonly inputValue = inputValue;
	protected readonly inputNumber = inputNumber;
	protected readonly receiptView = receiptView;
	protected readonly stampsForReward = STAMPS_FOR_REWARD;
	protected readonly canDiscount = canCurrent('discount');
	protected readonly methods: { key: PayMethod; label: string; icon: string }[] = [
		{ key: 'cash', label: tr('Cash'), icon: 'payments' },
		{ key: 'card', label: tr('Card'), icon: 'credit_card' },
		{ key: 'split', label: tr('Split'), icon: 'call_split' },
	];

	protected readonly categories = new BusinessCollection<LiveCategory>('menuCategories', (a, b) => a.order - b.order);
	protected readonly menu = new BusinessCollection<LiveMenuItem>('menuItems', (a, b) => a.name.localeCompare(b.name));
	protected readonly ingredients = new BusinessCollection<LiveIngredient>('ingredients');
	protected readonly guests = new BusinessCollection<LiveGuest>('guests');
	protected readonly promos = new BusinessCollection<LivePromo>('promoCodes');
	protected readonly shifts = new BusinessCollection<LiveShift>('shifts');
	protected readonly shift = computed(() => this.shifts.items()[0] ?? null);

	protected readonly category = signal('');
	protected readonly activeCategory = computed(() => this.category() || this.categories.items()[0]?.id || '');
	protected readonly query = signal('');
	protected readonly items = computed(() => {
		const query = this.query().trim().toLowerCase();
		return this.menu
			.items()
			.filter((item) => (query ? item.name.toLowerCase().includes(query) : item.categoryId === this.activeCategory()));
	});

	protected readonly cart = signal<CartLine[]>([]);
	protected readonly cartOpen = signal(false);
	protected readonly paying = signal<LiveOrder | null>(null);
	protected readonly channel = signal<Channel>('counter');
	protected readonly table = signal('');

	protected readonly phone = signal('');
	protected readonly newGuestName = signal('');
	protected readonly guest = computed(() => {
		const digits = phoneDigits(this.phone());
		return digits.length >= 4
			? (this.guests.items().find((guest) => phoneDigits(guest.phone).endsWith(digits)) ?? null)
			: null;
	});
	protected readonly canAddGuest = computed(() => !this.guest() && phoneDigits(this.phone()).length >= 10);
	protected readonly rewardDue = computed(() => (this.guest()?.stamps ?? 0) >= STAMPS_FOR_REWARD - 1);
	protected readonly giveReward = signal(false);
	protected readonly usePoints = signal(false);
	protected readonly promoCode = signal('');
	protected readonly promo = computed(() => {
		const code = this.promoCode().trim().toUpperCase();
		return code ? (this.promos.items().find((promo) => promo.code === code && promoUsable(promo)) ?? null) : null;
	});
	protected readonly manualPercent = signal(0);

	protected readonly subtotal = computed(() => sum(this.cart(), (line) => line.price * line.qty));
	protected readonly rewardValue = computed(() =>
		this.giveReward() && this.rewardDue() && this.cart().length ? Math.min(...this.cart().map((line) => line.price)) : 0,
	);
	protected readonly promoValue = computed(() => {
		const promo = this.promo();
		return promo ? promo.amount || (this.subtotal() * promo.percent) / 100 : 0;
	});
	protected readonly beforePoints = computed(() =>
		Math.min(this.subtotal(), this.rewardValue() + this.promoValue() + (this.subtotal() * this.manualPercent()) / 100),
	);
	protected readonly pointsUsed = computed(() =>
		this.usePoints() ? Math.floor(Math.min(this.guest()?.points ?? 0, this.subtotal() - this.beforePoints())) : 0,
	);
	protected readonly discount = computed(() => round2(this.beforePoints() + this.pointsUsed()));
	protected readonly total = computed(() => round2(this.subtotal() - this.discount()));
	protected readonly count = computed(() => sum(this.cart(), (line) => line.qty));

	protected readonly method = signal<PayMethod>('cash');
	protected readonly received = signal<number | null>(null);
	protected readonly cashPart = signal<number | null>(null);
	protected readonly change = computed(() => Math.max(0, (this.received() ?? 0) - this.total()));
	protected readonly canPay = computed(() => {
		if (!this.cart().length || !this.shift() || this.busy()) return false;
		if (this.method() === 'cash') return (this.received() ?? this.total()) >= this.total();
		if (this.method() === 'split') return (this.cashPart() ?? 0) > 0 && (this.cashPart() ?? 0) < this.total();
		return true;
	});

	protected readonly busy = signal(false);
	protected readonly done = signal<LiveReceipt | null>(null);

	constructor() {
		const browser = isPlatformBrowser(inject(PLATFORM_ID));
		effect(() => {
			const businessId = this._session.businessId();
			if (!browser || !businessId) return;

			void this.business.load(businessId);
			void this.categories.watch(businessId);
			void this.menu.watch(businessId);
			void this.ingredients.watch(businessId);
			void this.guests.watch(businessId);
			void this.promos.watch(businessId);
			void this.shifts.watch(businessId, (fs) => [fs.where('status', '==', 'open'), fs.limit(1)], 'open');
		});
		effect(() => {
			const orderId = this._query()?.get('order');
			const businessId = this._session.businessId();
			if (browser && orderId && businessId) void this._loadOrder(businessId, orderId);
		});
		inject(DestroyRef).onDestroy(() =>
			[this.categories, this.menu, this.ingredients, this.guests, this.promos, this.shifts].forEach((list) =>
				list.stop(),
			),
		);
	}

	protected add(item: LiveMenuItem) {
		if (!item.available) return;

		this.cart.update((lines) =>
			lines.some((line) => line.key === item.id)
				? lines.map((line) => (line.key === item.id ? { ...line, qty: line.qty + 1 } : line))
				: [
						...lines,
						{ key: item.id, itemId: item.id, categoryId: item.categoryId, name: item.name, price: item.price, qty: 1 },
					],
		);
	}

	protected changeQty(line: CartLine, delta: number) {
		this.cart.update((lines) =>
			lines
				.map((entry) => (entry.key === line.key ? { ...entry, qty: entry.qty + delta } : entry))
				.filter((entry) => entry.qty > 0),
		);
	}

	protected async pay() {
		if (!this.canPay()) return;

		this.busy.set(true);
		try {
			const order = this.paying();
			const receipt = await this.sales.checkout({
				lines: this.cart().map(({ key: _key, ...line }) => line),
				method: this.method(),
				cashPart: this.cashPart() ?? 0,
				discount: this.discount(),
				shiftId: this.shift()!.id,
				channel: order?.channel ?? this.channel(),
				table: order ? undefined : this.table().trim() || undefined,
				orderId: order?.id,
				orderNumber: order?.number,
				guest: this.guest(),
				newGuest: this.canAddGuest() ? { name: this.newGuestName().trim(), phone: this.phone().trim() } : null,
				rewardGiven: this.rewardValue() > 0,
				pointsUsed: this.pointsUsed(),
				promo: this.promo() ? { id: this.promo()!.id, code: this.promo()!.code } : null,
				menu: new Map(this.menu.items().map((item) => [item.id, item])),
				ingredients: new Map(this.ingredients.items().map((item) => [item.id, item])),
			});
			this.done.set(receipt);
			this.cartOpen.set(false);
		} catch {
			this.sales.error.set('A sale could not be saved. Check the connection and your access.');
		} finally {
			this.busy.set(false);
		}
	}

	protected print() {
		printArea(this._document);
	}

	protected newOrder() {
		this.done.set(null);
		this.cart.set([]);
		this.paying.set(null);
		this.phone.set('');
		this.newGuestName.set('');
		this.promoCode.set('');
		this.giveReward.set(false);
		this.usePoints.set(false);
		this.manualPercent.set(0);
		this.received.set(null);
		this.cashPart.set(null);
		this.method.set('cash');
		this.channel.set('counter');
		this.table.set('');
		if (this._query()?.get('order')) void this._router.navigate([], { queryParams: { order: null } });
	}

	private async _loadOrder(businessId: string, orderId: string) {
		try {
			const [db, fs] = await Promise.all([getDb(), import('firebase/firestore')]);
			const snapshot = await fs.getDoc(fs.doc(db, 'businesses', businessId, 'orders', orderId));
			if (!snapshot.exists()) return;

			const order = { ...(snapshot.data() as Omit<LiveOrder, 'id'>), id: snapshot.id };
			if (order.paid) return;

			this.paying.set(order);
			this.cart.set(order.lines.map((line, index) => ({ ...line, key: `${line.itemId}-${index}` })));
			this.cartOpen.set(true);
		} catch {
			this.sales.error.set('Could not load data.');
		}
	}
}
