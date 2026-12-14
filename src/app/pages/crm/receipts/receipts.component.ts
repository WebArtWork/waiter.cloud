import { DOCUMENT } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { TranslateDirective } from '@wawjs/ngx-translate';
import { RECEIPTS, receiptTotal, type Receipt } from '../../../feature/demo/demo-data';
import { CrmShellComponent } from '../../../layouts/crm-shell/crm-shell.component';
import { inputValue, money } from '../../../shared/format';
import { tr } from '../../../shared/i18n';
import { printArea } from '../../../shared/print';
import { ReceiptViewComponent } from '../../../shared/receipt-view/receipt-view.component';
import { canCurrent } from '../../../shared/role';

/** Demo receipts (P-04, P-08, L-01): search, review, reprint and refund with a reason. */
@Component({
	imports: [CrmShellComponent, TranslateDirective, ReceiptViewComponent],
	templateUrl: './receipts.component.html',
	host: { ngSkipHydration: 'true' },
})
export class ReceiptsComponent {
	private readonly _document = inject(DOCUMENT);

	protected readonly money = money;
	protected readonly inputValue = inputValue;
	protected readonly total = receiptTotal;
	protected readonly canRefund = canCurrent('refund');
	protected readonly methodLabel = { cash: tr('Cash'), card: tr('Card'), online: tr('Online') };

	protected readonly receipts = signal<Receipt[]>(RECEIPTS.map((receipt) => ({ ...receipt })));
	protected readonly query = signal('');
	protected readonly selectedId = signal<string | null>(null);
	protected readonly refundReason = signal('');
	protected readonly visible = computed(() => {
		const query = this.query().trim().toLowerCase();
		return this.receipts().filter(
			(receipt) =>
				!query ||
				receipt.number.includes(query) ||
				receipt.lines.some((line) => line.name.toLowerCase().includes(query)),
		);
	});
	protected readonly selected = computed(
		() => this.receipts().find((receipt) => receipt.id === this.selectedId()) ?? null,
	);

	protected print() {
		printArea(this._document);
	}

	protected refund(receipt: Receipt) {
		if (!this.refundReason().trim()) return;

		this.receipts.update((list) =>
			list.map((entry) => (entry.id === receipt.id ? { ...entry, refunded: true } : entry)),
		);
		this.refundReason.set('');
	}
}
