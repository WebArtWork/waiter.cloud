import { isPlatformBrowser } from '@angular/common';
import { Component, computed, DestroyRef, effect, inject, PLATFORM_ID, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslateDirective } from '@wawjs/ngx-translate';
import { BusinessCollection } from '../../../feature/firebase/business-collection';
import { CHANNEL_LABEL, dayOf, type Channel, type LiveOrder, type OrderStatus } from '../../../feature/sales/sales.model';
import { SessionService } from '../../../feature/session/session.service';
import { CrmShellComponent } from '../../../layouts/crm-shell/crm-shell.component';
import { money } from '../../../shared/format';
import { tr } from '../../../shared/i18n';
import { canCurrent, isPageAllowed } from '../../../shared/role';

type BoardStatus = 'new' | 'preparing' | 'ready';

const NEXT: Record<BoardStatus, OrderStatus> = { new: 'preparing', preparing: 'ready', ready: 'done' };

/**
 * Live order board (P-03, G-03, G-05): open orders from the till and the QR menu, updated live for
 * the bar screen. Unpaid guest orders go to the till for payment.
 */
@Component({
	imports: [CrmShellComponent, TranslateDirective, RouterLink],
	templateUrl: './orders-live.component.html',
	host: { ngSkipHydration: 'true' },
})
export class OrdersLiveComponent {
	private readonly _session = inject(SessionService);

	protected readonly money = money;
	protected readonly channelLabel = CHANNEL_LABEL;
	protected readonly canTakePayment = computed(() => isPageAllowed(this._session.role(), 'pos'));
	protected readonly canCancel = canCurrent('refund');
	protected readonly columns: { key: BoardStatus; label: string }[] = [
		{ key: 'new', label: tr('New') },
		{ key: 'preparing', label: tr('Preparing') },
		{ key: 'ready', label: tr('Ready') },
	];
	protected readonly actionLabel: Record<BoardStatus, string> = {
		new: tr('Start'),
		preparing: tr('Ready'),
		ready: tr('Handed over'),
	};
	protected readonly filters: { key: Channel | 'all'; label: string }[] = [
		{ key: 'all', label: tr('All') },
		{ key: 'counter', label: tr('Counter') },
		{ key: 'table', label: tr('Table') },
		{ key: 'pickup', label: tr('Pickup') },
	];

	protected readonly open = new BusinessCollection<LiveOrder>('orders', (a, b) => a.createdAt - b.createdAt);
	protected readonly today = new BusinessCollection<LiveOrder>('orders');
	protected readonly filter = signal<Channel | 'all'>('all');
	protected readonly active = signal<BoardStatus>('new');
	protected readonly now = signal(Date.now());
	protected readonly visible = computed(() =>
		this.open.items().filter((order) => this.filter() === 'all' || order.channel === this.filter()),
	);
	protected readonly doneCount = computed(() => this.today.items().filter((order) => order.status === 'done').length);

	constructor() {
		const browser = isPlatformBrowser(inject(PLATFORM_ID));
		effect(() => {
			const businessId = this._session.businessId();
			if (!browser || !businessId) return;

			void this.open.watch(businessId, (fs) => [fs.where('status', 'in', ['new', 'preparing', 'ready'])], 'open');
			const day = dayOf();
			void this.today.watch(businessId, (fs) => [fs.where('day', '==', day)], day);
		});

		const timer = browser ? setInterval(() => this.now.set(Date.now()), 30_000) : undefined;
		inject(DestroyRef).onDestroy(() => {
			clearInterval(timer);
			this.open.stop();
			this.today.stop();
		});
	}

	protected inColumn(status: BoardStatus) {
		return this.visible().filter((order) => order.status === status);
	}

	protected minutes(order: LiveOrder) {
		return Math.max(0, Math.floor((this.now() - order.createdAt) / 60_000));
	}

	protected advance(order: LiveOrder) {
		const status = order.status as BoardStatus;
		void this.open.update(order.id, { status: NEXT[status], statusAt: Date.now() });
	}

	protected cancel(order: LiveOrder) {
		void this.open.update(order.id, { status: 'cancelled', statusAt: Date.now() });
	}
}
