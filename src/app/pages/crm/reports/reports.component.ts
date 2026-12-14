import { DOCUMENT } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { TranslateDirective } from '@wawjs/ngx-translate';
import {
	INCOME_LEDGER,
	LEGAL,
	MENU,
	RECEIPTS,
	itemCost,
	receiptTotal,
} from '../../../feature/demo/demo-data';
import { CrmShellComponent } from '../../../layouts/crm-shell/crm-shell.component';
import { money, sum } from '../../../shared/format';
import { tr } from '../../../shared/i18n';
import { printArea } from '../../../shared/print';

type Tab = 'sales' | 'items' | 'legal';

/**
 * Demo reports (R-02..R-05, L-03..L-05): sales by payment method and staff, item profitability, and
 * the legal records an FOP keeps: the income ledger, single tax estimate and export for the
 * accountant.
 */
@Component({
	imports: [CrmShellComponent, TranslateDirective],
	templateUrl: './reports.component.html',
	host: { ngSkipHydration: 'true' },
})
export class ReportsComponent {
	private readonly _document = inject(DOCUMENT);

	protected readonly money = money;
	protected readonly legal = LEGAL;
	protected readonly tabs: { key: Tab; label: string }[] = [
		{ key: 'sales', label: tr('Sales') },
		{ key: 'items', label: tr('Items') },
		{ key: 'legal', label: tr('Tax and legal') },
	];
	protected readonly tab = signal<Tab>('sales');

	private readonly _sold = RECEIPTS.filter((receipt) => !receipt.refunded);
	protected readonly byMethod = [
		{ label: tr('Cash'), amount: sum(this._sold.filter((r) => r.method === 'cash'), receiptTotal) },
		{ label: tr('Card'), amount: sum(this._sold.filter((r) => r.method === 'card'), receiptTotal) },
		{ label: tr('Online'), amount: sum(this._sold.filter((r) => r.method === 'online'), receiptTotal) },
	];
	protected readonly salesTotal = sum(this.byMethod, (row) => row.amount);

	protected readonly itemRows = computed(() => {
		const counts = new Map<string, number>();
		for (const receipt of this._sold) {
			for (const line of receipt.lines) {
				const name = line.name.replace(/ [ML]$/, '');
				counts.set(name, (counts.get(name) ?? 0) + line.qty);
			}
		}

		return MENU.map((item) => {
			const qty = counts.get(item.name) ?? 0;
			const cost = itemCost(item);
			return { name: item.name, qty, revenue: qty * item.price, profit: qty * (item.price - cost) };
		})
			.filter((row) => row.qty)
			.sort((a, b) => b.profit - a.profit);
	});

	protected readonly ledger = INCOME_LEDGER.map((day) => ({ ...day, total: day.cash + day.card }));
	protected readonly ledgerTotal = sum(this.ledger, (day) => day.total);
	/** Single tax group 3: 5% of income, without VAT. */
	protected readonly singleTax = this.ledgerTotal * 0.05;

	protected print() {
		printArea(this._document);
	}

	protected exportCsv() {
		const rows = [
			['date', 'cash', 'card', 'total'],
			...this.ledger.map((day) => [day.date, day.cash, day.card, day.total]),
		];
		const blob = new Blob([rows.map((row) => row.join(';')).join('\n')], { type: 'text/csv' });
		const link = this._document.createElement('a');
		link.href = URL.createObjectURL(blob);
		link.download = 'income-ledger-2026-12.csv';
		link.click();
		URL.revokeObjectURL(link.href);
	}
}
