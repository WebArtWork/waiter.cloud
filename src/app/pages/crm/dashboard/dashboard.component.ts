import { Component, computed } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslateDirective } from '@wawjs/ngx-translate';
import {
	INGREDIENTS,
	MENU,
	ORDERS,
	RECEIPTS,
	SALES_BY_HOUR,
	itemCost,
	receiptTotal,
} from '../../../feature/demo/demo-data';
import { CrmShellComponent } from '../../../layouts/crm-shell/crm-shell.component';
import { money, sum } from '../../../shared/format';

/** Demo dashboard (R-01): today at a glance. */
@Component({
	imports: [CrmShellComponent, RouterLink, TranslateDirective],
	templateUrl: './dashboard.component.html',
	host: { ngSkipHydration: 'true' },
})
export class DashboardComponent {
	protected readonly money = money;
	private readonly _sold = RECEIPTS.filter((receipt) => !receipt.refunded);
	protected readonly revenue = sum(this._sold, receiptTotal);
	protected readonly receipts = this._sold.length;
	protected readonly average = this.revenue / Math.max(1, this.receipts);
	protected readonly margin = Math.round(
		(MENU.reduce((total, item) => total + (item.price - itemCost(item)) / item.price, 0) / MENU.length) * 100,
	);
	protected readonly hours = SALES_BY_HOUR;
	protected readonly peak = Math.max(...SALES_BY_HOUR.map((hour) => hour.amount));
	protected readonly openOrders = ORDERS.filter((order) => order.status !== 'done').length;
	protected readonly lowStock = INGREDIENTS.filter((item) => item.level < item.minimum);
	protected readonly recent = RECEIPTS.slice(0, 4).map((receipt) => ({
		...receipt,
		total: receiptTotal(receipt),
	}));
	protected readonly topSellers = computed(() => {
		const counts = new Map<string, number>();
		for (const receipt of this._sold) {
			for (const line of receipt.lines) counts.set(line.name, (counts.get(line.name) ?? 0) + line.qty);
		}
		const list = [...counts].sort((a, b) => b[1] - a[1]).slice(0, 5);
		const top = list[0]?.[1] ?? 1;
		return list.map(([name, qty]) => ({ name, qty, share: Math.round((qty / top) * 100) }));
	});
}
