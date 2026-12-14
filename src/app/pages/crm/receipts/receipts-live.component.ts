import { DOCUMENT, isPlatformBrowser } from '@angular/common';
import { Component, computed, DestroyRef, effect, inject, PLATFORM_ID, signal } from '@angular/core';
import { TranslateDirective } from '@wawjs/ngx-translate';
import { BusinessProfileService } from '../../../feature/business/business-profile.service';
import { BusinessCollection } from '../../../feature/firebase/business-collection';
import {
	dayOf,
	METHOD_LABEL,
	receiptView,
	timeOf,
	type LiveReceipt,
	type LiveShift,
} from '../../../feature/sales/sales.model';
import { SalesService } from '../../../feature/sales/sales.service';
import { SessionService } from '../../../feature/session/session.service';
import { CrmShellComponent } from '../../../layouts/crm-shell/crm-shell.component';
import { inputValue, money } from '../../../shared/format';
import { printArea } from '../../../shared/print';
import { ReceiptViewComponent } from '../../../shared/receipt-view/receipt-view.component';
import { canCurrent } from '../../../shared/role';

/**
 * Live receipts (P-04, P-06, L-01): receipts of a day from Firestore, search, reprint and refund
 * with a reason. A cash refund is taken from the open shift's till.
 */
@Component({
	imports: [CrmShellComponent, TranslateDirective, ReceiptViewComponent],
	templateUrl: './receipts-live.component.html',
	host: { ngSkipHydration: 'true' },
})
export class ReceiptsLiveComponent {
	private readonly _document = inject(DOCUMENT);
	private readonly _session = inject(SessionService);
	protected readonly sales = inject(SalesService);
	protected readonly business = inject(BusinessProfileService);

	protected readonly money = money;
	protected readonly timeOf = timeOf;
	protected readonly inputValue = inputValue;
	protected readonly receiptView = receiptView;
	protected readonly methodLabel = METHOD_LABEL;
	protected readonly canRefund = canCurrent('refund');
	protected readonly today = dayOf();

	protected readonly receipts = new BusinessCollection<LiveReceipt>('receipts', (a, b) => b.createdAt - a.createdAt);
	protected readonly shifts = new BusinessCollection<LiveShift>('shifts');
	protected readonly day = signal(dayOf());
	protected readonly query = signal('');
	protected readonly selectedId = signal<string | null>(null);
	protected readonly refundReason = signal('');
	protected readonly visible = computed(() => {
		const query = this.query().trim().toLowerCase();
		return this.receipts
			.items()
			.filter(
				(receipt) =>
					!query ||
					receipt.number.includes(query) ||
					receipt.lines.some((line) => line.name.toLowerCase().includes(query)),
			);
	});
	protected readonly selected = computed(
		() => this.receipts.items().find((receipt) => receipt.id === this.selectedId()) ?? null,
	);

	constructor() {
		const browser = isPlatformBrowser(inject(PLATFORM_ID));
		effect(() => {
			const businessId = this._session.businessId();
			if (!browser || !businessId) return;

			void this.business.load(businessId);
			const day = this.day();
			void this.receipts.watch(businessId, (fs) => [fs.where('day', '==', day)], day);
			if (this.canRefund) {
				void this.shifts.watch(businessId, (fs) => [fs.where('status', '==', 'open'), fs.limit(1)], 'open');
			}
		});
		inject(DestroyRef).onDestroy(() => {
			this.receipts.stop();
			this.shifts.stop();
		});
	}

	protected setDay(value: string) {
		if (/^\d{4}-\d{2}-\d{2}$/.test(value)) {
			this.day.set(value);
			this.selectedId.set(null);
		}
	}

	protected print() {
		printArea(this._document);
	}

	protected refund(receipt: LiveReceipt) {
		const reason = this.refundReason().trim();
		if (!reason) return;

		void this.sales.refund(receipt.id, reason, this.shifts.items()[0]?.id ?? '');
		this.refundReason.set('');
	}
}
