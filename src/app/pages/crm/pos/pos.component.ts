import { DOCUMENT } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { TranslateDirective } from '@wawjs/ngx-translate';
import {
	CATEGORIES,
	GUESTS,
	MENU,
	MODIFIERS,
	type MenuItem,
	type PayMethod,
	type Receipt,
} from '../../../feature/demo/demo-data';
import { CrmShellComponent } from '../../../layouts/crm-shell/crm-shell.component';
import { inputNumber, inputValue, money, sum } from '../../../shared/format';
import { tr } from '../../../shared/i18n';
import { printArea } from '../../../shared/print';
import { ReceiptViewComponent } from '../../../shared/receipt-view/receipt-view.component';
import { canCurrent } from '../../../shared/role';

interface CartLine {
	key: string;
	name: string;
	options: string[];
	price: number;
	qty: number;
	coffee: boolean;
}

const PROMOS: Record<string, { percent?: number; amount?: number }> = {
	MORNING10: { percent: 10 },
	FRIEND: { amount: 50 },
	STUDENT: { percent: 15 },
};

/**
 * Demo till (P-01, P-02, P-07, M-02, C-02..C-04): menu grid, variants and modifiers, cart, guest
 * loyalty, promo codes and manual discounts, cash with change or card, and a printable receipt.
 */
@Component({
	imports: [CrmShellComponent, TranslateDirective, ReceiptViewComponent],
	templateUrl: './pos.component.html',
	host: { ngSkipHydration: 'true' },
})
export class PosComponent {
	private readonly _document = inject(DOCUMENT);

	protected readonly money = money;
	protected readonly inputValue = inputValue;
	protected readonly inputNumber = inputNumber;
	protected readonly categories = CATEGORIES;
	protected readonly modifierGroups = MODIFIERS;
	protected readonly canDiscount = canCurrent('discount');
	protected readonly methods: { key: PayMethod | 'split'; label: string; icon: string }[] = [
		{ key: 'cash', label: tr('Cash'), icon: 'payments' },
		{ key: 'card', label: tr('Card'), icon: 'credit_card' },
		{ key: 'split', label: tr('Split'), icon: 'call_split' },
	];

	protected readonly category = signal('coffee');
	protected readonly query = signal('');
	protected readonly items = computed(() => {
		const query = this.query().trim().toLowerCase();
		return MENU.filter((item) =>
			query ? item.name.toLowerCase().includes(query) : item.categoryId === this.category(),
		);
	});

	protected readonly picking = signal<MenuItem | null>(null);
	protected readonly variant = signal(0);
	protected readonly options = signal<string[]>([]);

	protected readonly cart = signal<CartLine[]>([]);
	protected readonly cartOpen = signal(false);
	protected readonly phone = signal('');
	protected readonly guest = computed(() => {
		const digits = this.phone().replace(/\D/g, '');
		return digits.length >= 4
			? (GUESTS.find((guest) => guest.phone.replace(/\D/g, '').endsWith(digits)) ?? null)
			: null;
	});
	protected readonly freeCoffee = signal(false);
	protected readonly promo = signal('');
	protected readonly manualPercent = signal(0);

	protected readonly subtotal = computed(() => sum(this.cart(), (line) => line.price * line.qty));
	protected readonly discount = computed(() => {
		const subtotal = this.subtotal();
		const promo = PROMOS[this.promo().trim().toUpperCase()];
		const coffees = this.cart().filter((line) => line.coffee);
		const cheapestCoffee = coffees.length ? Math.min(...coffees.map((line) => line.price)) : 0;
		const reward = this.freeCoffee() ? cheapestCoffee : 0;
		const promoValue = promo ? (promo.amount ?? (subtotal * (promo.percent ?? 0)) / 100) : 0;
		const manual = (subtotal * this.manualPercent()) / 100;

		return Math.min(subtotal, Math.round((reward + promoValue + manual) * 100) / 100);
	});
	protected readonly total = computed(() => this.subtotal() - this.discount());
	protected readonly promoValid = computed(() => !!PROMOS[this.promo().trim().toUpperCase()]);
	protected readonly count = computed(() => sum(this.cart(), (line) => line.qty));

	protected readonly method = signal<PayMethod | 'split'>('cash');
	protected readonly received = signal<number | null>(null);
	protected readonly cashPart = signal<number | null>(null);
	protected readonly change = computed(() => Math.max(0, (this.received() ?? 0) - this.total()));
	protected readonly canPay = computed(() => {
		if (!this.cart().length) return false;
		if (this.method() === 'cash') return (this.received() ?? this.total()) >= this.total();
		if (this.method() === 'split') return (this.cashPart() ?? 0) > 0 && (this.cashPart() ?? 0) < this.total();
		return true;
	});

	protected readonly done = signal<Receipt | null>(null);
	private _number = 215;

	protected pick(item: MenuItem) {
		if (!item.available) return;

		if (!item.variants.length && !item.modifiers.length) {
			this._add(item, item.name, [], item.price);
			return;
		}

		this.variant.set(0);
		this.options.set([]);
		this.picking.set(item);
	}

	protected toggleOption(name: string) {
		this.options.update((list) => (list.includes(name) ? list.filter((option) => option !== name) : [...list, name]));
	}

	protected pickedPrice(item: MenuItem) {
		const base = item.variants[this.variant()]?.price ?? item.price;
		const extras = item.modifiers
			.flatMap((key) => MODIFIERS[key].options)
			.filter((option) => this.options().includes(option.name));

		return base + sum(extras, (option) => option.price);
	}

	protected confirmPick() {
		const item = this.picking();
		if (!item) return;

		const variant = item.variants[this.variant()];
		this._add(item, variant ? `${item.name} ${variant.name}` : item.name, this.options(), this.pickedPrice(item));
		this.picking.set(null);
	}

	protected changeQty(line: CartLine, delta: number) {
		this.cart.update((lines) =>
			lines
				.map((entry) => (entry.key === line.key ? { ...entry, qty: entry.qty + delta } : entry))
				.filter((entry) => entry.qty > 0),
		);
	}

	protected pay() {
		if (!this.canPay()) return;

		const now = new Date();
		this.done.set({
			id: 'new',
			number: String(this._number++).padStart(4, '0'),
			date: now.toISOString().slice(0, 10),
			time: now.toTimeString().slice(0, 5),
			cashier: 'Olena Kovalenko',
			method: this.method() === 'cash' ? 'cash' : 'card',
			lines: this.cart().map((line) => ({
				name: [line.name, ...line.options].join(', '),
				qty: line.qty,
				price: line.price,
			})),
			discount: this.discount(),
			refunded: false,
		});
		this.cartOpen.set(false);
	}

	protected print() {
		printArea(this._document);
	}

	protected newOrder() {
		this.done.set(null);
		this.cart.set([]);
		this.phone.set('');
		this.promo.set('');
		this.freeCoffee.set(false);
		this.manualPercent.set(0);
		this.received.set(null);
		this.cashPart.set(null);
		this.method.set('cash');
	}

	private _add(item: MenuItem, name: string, options: string[], price: number) {
		const key = `${name}|${options.join('|')}`;
		this.cart.update((lines) =>
			lines.some((line) => line.key === key)
				? lines.map((line) => (line.key === key ? { ...line, qty: line.qty + 1 } : line))
				: [...lines, { key, name, options, price, qty: 1, coffee: item.categoryId === 'coffee' }],
		);
	}
}
