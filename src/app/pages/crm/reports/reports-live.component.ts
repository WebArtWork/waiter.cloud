import { DOCUMENT, isPlatformBrowser } from '@angular/common';
import { Component, computed, DestroyRef, effect, inject, PLATFORM_ID, signal } from '@angular/core';
import { TranslateDirective } from '@wawjs/ngx-translate';
import { BusinessProfileService } from '../../../feature/business/business-profile.service';
import { BusinessCollection } from '../../../feature/firebase/business-collection';
import {
	CHANNEL_LABEL,
	dayOf,
	daysAgo,
	round2,
	type LiveIngredient,
	type LiveMenuItem,
	type LiveReceipt,
} from '../../../feature/sales/sales.model';
import { SessionService } from '../../../feature/session/session.service';
import { CrmShellComponent } from '../../../layouts/crm-shell/crm-shell.component';
import { money, sum } from '../../../shared/format';
import { tr } from '../../../shared/i18n';
import { printArea } from '../../../shared/print';
import { canCurrent } from '../../../shared/role';

type Tab = 'sales' | 'items' | 'legal';
type Period = 'today' | 'week' | 'month' | 'lastMonth';

interface Row {
	label: string;
	amount: number;
	translate?: boolean;
}

/** Single tax rates by FOP group; group 3 is 5% of income without VAT. */
const SINGLE_TAX: Record<string, number> = { '3': 0.05 };

/**
 * Live reports (R-02, R-05, R-06, L-06..L-09) from receipts: sales by payment, channel, cashier and
 * hour; items sold with gross profit; and the FOP income ledger with a single tax estimate, printing
 * and CSV for the accountant. Refunded receipts are left out of income.
 */
@Component({
	imports: [CrmShellComponent, TranslateDirective],
	templateUrl: './reports-live.component.html',
	host: { ngSkipHydration: 'true' },
})
export class ReportsLiveComponent {
	private readonly _document = inject(DOCUMENT);
	private readonly _session = inject(SessionService);
	protected readonly business = inject(BusinessProfileService);

	protected readonly money = money;
	protected readonly showProfit = canCurrent('editStock');
	protected readonly tabs: { key: Tab; label: string }[] = [
		{ key: 'sales', label: tr('Sales') },
		{ key: 'items', label: tr('Items') },
		{ key: 'legal', label: tr('Tax and legal') },
	];
	protected readonly periods: { key: Period; label: string }[] = [
		{ key: 'today', label: tr('Today') },
		{ key: 'week', label: tr('7 days') },
		{ key: 'month', label: tr('This month') },
		{ key: 'lastMonth', label: tr('Last month') },
	];
	protected readonly tab = signal<Tab>('sales');
	protected readonly period = signal<Period>('today');
	protected readonly range = computed(() => {
		const now = new Date();
		switch (this.period()) {
			case 'today':
				return { from: dayOf(), to: dayOf() };
			case 'week':
				return { from: daysAgo(6), to: dayOf() };
			case 'month':
				return { from: dayOf(new Date(now.getFullYear(), now.getMonth(), 1)), to: dayOf() };
			case 'lastMonth':
				return {
					from: dayOf(new Date(now.getFullYear(), now.getMonth() - 1, 1)),
					to: dayOf(new Date(now.getFullYear(), now.getMonth(), 0)),
				};
		}
	});

	protected readonly receipts = new BusinessCollection<LiveReceipt>('receipts');
	protected readonly menu = new BusinessCollection<LiveMenuItem>('menuItems');
	protected readonly ingredients = new BusinessCollection<LiveIngredient>('ingredients');

	private readonly _sold = computed(() => this.receipts.items().filter((receipt) => !receipt.refunded));
	protected readonly salesTotal = computed(() => sum(this._sold(), (receipt) => receipt.total));
	protected readonly refunds = computed(() =>
		sum(this.receipts.items().filter((receipt) => receipt.refunded), (receipt) => receipt.total),
	);
	protected readonly byMethod = computed<Row[]>(() => [
		{ label: tr('Cash'), amount: sum(this._sold(), (receipt) => receipt.cash), translate: true },
		{ label: tr('Card'), amount: sum(this._sold(), (receipt) => receipt.card), translate: true },
	]);
	protected readonly byChannel = computed<Row[]>(() =>
		this._group((receipt) => CHANNEL_LABEL[receipt.channel] ?? receipt.channel, true),
	);
	protected readonly byCashier = computed<Row[]>(() => this._group((receipt) => receipt.cashierName || '–'));
	protected readonly byHour = computed<Row[]>(() =>
		this._group((receipt) => `${String(new Date(receipt.createdAt).getHours()).padStart(2, '0')}:00`).sort((a, b) =>
			a.label.localeCompare(b.label),
		),
	);

	protected readonly soldCount = computed(() => this._sold().length);
	protected readonly blocks = computed(() => [
		{ title: tr('By payment'), rows: this.byMethod() },
		{ title: tr('By channel'), rows: this.byChannel() },
		{ title: tr('By cashier'), rows: this.byCashier() },
		{ title: tr('By hour'), rows: this.byHour() },
	]);

	protected readonly itemRows = computed(() => {
		const costs = new Map(this.ingredients.items().map((item) => [item.id, item.cost]));
		const unitCost = new Map(
			this.menu.items().map((item) => [
				item.id,
				(item.recipe ?? []).reduce((total, part) => total + part.amount * (costs.get(part.ingredientId) ?? 0), 0),
			]),
		);
		const rows = new Map<string, { name: string; qty: number; revenue: number; cost: number }>();
		for (const receipt of this._sold()) {
			const share = receipt.subtotal ? receipt.total / receipt.subtotal : 1;
			for (const line of receipt.lines) {
				const row = rows.get(line.itemId || line.name) ?? { name: line.name, qty: 0, revenue: 0, cost: 0 };
				row.qty += line.qty;
				row.revenue += line.qty * line.price * share;
				row.cost += line.qty * (unitCost.get(line.itemId) ?? 0);
				rows.set(line.itemId || line.name, row);
			}
		}
		return [...rows.values()]
			.map((row) => ({ ...row, revenue: round2(row.revenue), profit: round2(row.revenue - row.cost) }))
			.sort((a, b) => b.revenue - a.revenue);
	});

	protected readonly ledger = computed(() => {
		const days = new Map<string, { date: string; cash: number; card: number }>();
		for (const receipt of this._sold()) {
			const day = days.get(receipt.day) ?? { date: receipt.day, cash: 0, card: 0 };
			day.cash += receipt.cash;
			day.card += receipt.card;
			days.set(receipt.day, day);
		}
		return [...days.values()]
			.sort((a, b) => a.date.localeCompare(b.date))
			.map((day) => ({ date: day.date, cash: round2(day.cash), card: round2(day.card), total: round2(day.cash + day.card) }));
	});
	protected readonly ledgerTotal = computed(() => sum(this.ledger(), (day) => day.total));
	protected readonly taxRate = computed(() => SINGLE_TAX[this.business.profile().taxGroup] ?? null);
	protected readonly singleTax = computed(() => round2(this.ledgerTotal() * (this.taxRate() ?? 0)));

	constructor() {
		const browser = isPlatformBrowser(inject(PLATFORM_ID));
		effect(() => {
			const businessId = this._session.businessId();
			if (!browser || !businessId) return;

			const { from, to } = this.range();
			void this.business.load(businessId);
			void this.receipts.watch(businessId, (fs) => [fs.where('day', '>=', from), fs.where('day', '<=', to)], `${from}:${to}`);
			if (this.showProfit) {
				void this.menu.watch(businessId);
				void this.ingredients.watch(businessId);
			}
		});
		inject(DestroyRef).onDestroy(() => [this.receipts, this.menu, this.ingredients].forEach((list) => list.stop()));
	}

	protected print() {
		printArea(this._document);
	}

	protected exportCsv() {
		const { from, to } = this.range();
		const rows = [
			['date', 'cash', 'card', 'total'],
			...this.ledger().map((day) => [day.date, day.cash, day.card, day.total]),
			['total', '', '', this.ledgerTotal()],
		];
		const blob = new Blob([rows.map((row) => row.join(';')).join('\n')], { type: 'text/csv' });
		const link = this._document.createElement('a');
		link.href = URL.createObjectURL(blob);
		link.download = `income-ledger-${from}-${to}.csv`;
		link.click();
		URL.revokeObjectURL(link.href);
	}

	private _group(key: (receipt: LiveReceipt) => string, translate = false): Row[] {
		const groups = new Map<string, number>();
		for (const receipt of this._sold()) groups.set(key(receipt), (groups.get(key(receipt)) ?? 0) + receipt.total);
		return [...groups]
			.map(([label, amount]) => ({ label, amount: round2(amount), translate }))
			.sort((a, b) => b.amount - a.amount);
	}
}
