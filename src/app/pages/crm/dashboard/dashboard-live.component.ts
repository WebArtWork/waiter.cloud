import { isPlatformBrowser } from '@angular/common';
import { Component, computed, DestroyRef, effect, inject, PLATFORM_ID } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslateDirective } from '@wawjs/ngx-translate';
import { BusinessCollection } from '../../../feature/firebase/business-collection';
import {
	dayOf,
	expectedCash,
	shiftTotals,
	timeOf,
	type LiveIngredient,
	type LiveOrder,
	type LiveReceipt,
	type LiveShift,
} from '../../../feature/sales/sales.model';
import { SessionService } from '../../../feature/session/session.service';
import { CrmShellComponent } from '../../../layouts/crm-shell/crm-shell.component';
import { money, sum } from '../../../shared/format';

/** Live dashboard (R-01): today from receipts, the open shift, open orders and low stock. */
@Component({
	imports: [CrmShellComponent, RouterLink, TranslateDirective],
	templateUrl: './dashboard-live.component.html',
	host: { ngSkipHydration: 'true' },
})
export class DashboardLiveComponent {
	private readonly _session = inject(SessionService);

	protected readonly money = money;
	protected readonly timeOf = timeOf;
	protected readonly receiptList = new BusinessCollection<LiveReceipt>('receipts', (a, b) => b.createdAt - a.createdAt);
	protected readonly orders = new BusinessCollection<LiveOrder>('orders');
	protected readonly shifts = new BusinessCollection<LiveShift>('shifts');
	protected readonly ingredients = new BusinessCollection<LiveIngredient>('ingredients');

	private readonly _sold = computed(() => this.receiptList.items().filter((receipt) => !receipt.refunded));
	protected readonly revenue = computed(() => sum(this._sold(), (receipt) => receipt.total));
	protected readonly receipts = computed(() => this._sold().length);
	protected readonly average = computed(() => this.revenue() / Math.max(1, this.receipts()));
	protected readonly margin = computed(() => {
		const revenue = this.revenue();
		return revenue ? Math.round(((revenue - sum(this._sold(), (receipt) => receipt.cost)) / revenue) * 100) : 0;
	});
	protected readonly hours = computed(() => {
		const byHour = new Map<number, number>();
		for (const receipt of this._sold()) {
			const hour = new Date(receipt.createdAt).getHours();
			byHour.set(hour, (byHour.get(hour) ?? 0) + receipt.total);
		}
		const used = [...byHour.keys()];
		const from = Math.min(8, ...used);
		const to = Math.max(from + 5, ...used, new Date().getHours());
		return Array.from({ length: to - from + 1 }, (_v, index) => ({
			hour: String(from + index).padStart(2, '0'),
			amount: byHour.get(from + index) ?? 0,
		}));
	});
	protected readonly peak = computed(() => Math.max(0, ...this.hours().map((hour) => hour.amount)));
	protected readonly shift = computed(() => this.shifts.items()[0] ?? null);
	protected readonly cashInTill = computed(() => {
		const shift = this.shift();
		return shift ? expectedCash(shift, shiftTotals(shift.id, this.receiptList.items())) : 0;
	});
	protected readonly lowStock = computed(() => this.ingredients.items().filter((item) => item.level < item.minimum));
	protected readonly recent = computed(() => this.receiptList.items().slice(0, 4));
	protected readonly topSellers = computed(() => {
		const counts = new Map<string, number>();
		for (const receipt of this._sold()) {
			for (const line of receipt.lines) counts.set(line.name, (counts.get(line.name) ?? 0) + line.qty);
		}
		const list = [...counts].sort((a, b) => b[1] - a[1]).slice(0, 5);
		const top = list[0]?.[1] ?? 1;
		return list.map(([name, qty]) => ({ name, qty, share: Math.round((qty / top) * 100) }));
	});

	constructor() {
		const browser = isPlatformBrowser(inject(PLATFORM_ID));
		effect(() => {
			const businessId = this._session.businessId();
			if (!browser || !businessId) return;

			const today = dayOf();
			void this.receiptList.watch(businessId, (fs) => [fs.where('day', '==', today)], today);
			void this.orders.watch(businessId, (fs) => [fs.where('status', 'in', ['new', 'preparing', 'ready'])], 'open');
			void this.shifts.watch(businessId, (fs) => [fs.where('status', '==', 'open'), fs.limit(1)], 'open');
			void this.ingredients.watch(businessId);
		});
		inject(DestroyRef).onDestroy(() =>
			[this.receiptList, this.orders, this.shifts, this.ingredients].forEach((list) => list.stop()),
		);
	}
}
