import { Component, computed, signal } from '@angular/core';
import { TranslateDirective } from '@wawjs/ngx-translate';
import { CASH_MOVES, RECEIPTS, receiptTotal } from '../../../feature/demo/demo-data';
import { CrmShellComponent } from '../../../layouts/crm-shell/crm-shell.component';
import { inputNumber, inputValue, money, sum } from '../../../shared/format';

/**
 * Demo shift (P-05, P-06, L-02): opening float, cash in and out, X report during the shift and the Z
 * report with a cash count when it closes.
 */
@Component({
	imports: [CrmShellComponent, TranslateDirective],
	templateUrl: './shift.component.html',
	host: { ngSkipHydration: 'true' },
})
export class ShiftComponent {
	protected readonly money = money;
	protected readonly inputNumber = inputNumber;
	protected readonly inputValue = inputValue;

	private readonly _sold = RECEIPTS.filter((receipt) => !receipt.refunded);
	protected readonly cashSales = sum(this._sold.filter((r) => r.method === 'cash'), receiptTotal);
	protected readonly cardSales = sum(this._sold.filter((r) => r.method !== 'cash'), receiptTotal);
	protected readonly refunds = sum(RECEIPTS.filter((r) => r.refunded), receiptTotal);
	protected readonly discounts = sum(RECEIPTS, (r) => r.discount);

	protected readonly open = signal(true);
	protected readonly moves = signal(CASH_MOVES.map((move) => ({ ...move })));
	protected readonly moveAmount = signal<number | null>(null);
	protected readonly moveNote = signal('');
	protected readonly counted = signal<number | null>(null);
	protected readonly closed = signal(false);

	protected readonly expectedCash = computed(
		() => sum(this.moves(), (move) => move.amount) + this.cashSales - this.refundsCash,
	);
	protected readonly difference = computed(() =>
		this.counted() === null ? null : (this.counted() ?? 0) - this.expectedCash(),
	);
	private readonly refundsCash = sum(RECEIPTS.filter((r) => r.refunded && r.method === 'cash'), receiptTotal);

	protected addMove(direction: 1 | -1) {
		const amount = this.moveAmount();
		if (!amount || amount <= 0) return;

		const now = new Date().toTimeString().slice(0, 5);
		this.moves.update((list) => [
			...list,
			{ time: now, kind: direction > 0 ? 'in' : 'out', note: this.moveNote() || '', amount: amount * direction },
		]);
		this.moveAmount.set(null);
		this.moveNote.set('');
	}

	protected close() {
		if (this.counted() === null) return;
		this.closed.set(true);
		this.open.set(false);
	}

	protected reopen() {
		this.closed.set(false);
		this.open.set(true);
		this.counted.set(null);
	}
}
