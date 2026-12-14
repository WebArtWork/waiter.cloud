import { Component, computed, signal } from '@angular/core';
import { TranslateDirective } from '@wawjs/ngx-translate';
import { ORDERS, type Channel, type Order, type OrderStatus } from '../../../feature/demo/demo-data';
import { CrmShellComponent } from '../../../layouts/crm-shell/crm-shell.component';
import { money } from '../../../shared/format';
import { tr } from '../../../shared/i18n';

const NEXT: Record<OrderStatus, OrderStatus | null> = {
	new: 'preparing',
	preparing: 'ready',
	ready: 'done',
	done: null,
};

/** Demo order screen (P-03, G-03, G-04): one board for counter, table and pickup orders. */
@Component({
	imports: [CrmShellComponent, TranslateDirective],
	templateUrl: './orders.component.html',
	host: { ngSkipHydration: 'true' },
})
export class OrdersComponent {
	protected readonly money = money;
	protected readonly columns: { key: OrderStatus; label: string }[] = [
		{ key: 'new', label: tr('New') },
		{ key: 'preparing', label: tr('Preparing') },
		{ key: 'ready', label: tr('Ready') },
	];
	protected readonly channelLabel: Record<Channel, string> = {
		counter: tr('Counter'),
		table: tr('Table'),
		pickup: tr('Pickup'),
	};
	protected readonly actionLabel: Record<OrderStatus, string> = {
		new: tr('Start'),
		preparing: tr('Ready'),
		ready: tr('Handed over'),
		done: '',
	};
	protected readonly filters: { key: Channel | 'all'; label: string }[] = [
		{ key: 'all', label: tr('All') },
		{ key: 'counter', label: tr('Counter') },
		{ key: 'table', label: tr('Table') },
		{ key: 'pickup', label: tr('Pickup') },
	];

	protected readonly orders = signal<Order[]>(ORDERS.map((order) => ({ ...order })));
	protected readonly filter = signal<Channel | 'all'>('all');
	protected readonly active = signal<OrderStatus>('new');
	protected readonly visible = computed(() =>
		this.orders().filter((order) => this.filter() === 'all' || order.channel === this.filter()),
	);
	protected readonly doneCount = computed(() => this.orders().filter((order) => order.status === 'done').length);

	protected inColumn(status: OrderStatus) {
		return this.visible().filter((order) => order.status === status);
	}

	protected advance(order: Order) {
		const next = NEXT[order.status];
		if (!next) return;

		this.orders.update((list) => list.map((entry) => (entry.id === order.id ? { ...entry, status: next } : entry)));
	}
}
