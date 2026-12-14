import { DOCUMENT, isPlatformBrowser } from '@angular/common';
import { Component, computed, DestroyRef, effect, inject, PLATFORM_ID, signal } from '@angular/core';
import { TranslateDirective } from '@wawjs/ngx-translate';
import { AuthService } from '../../../feature/auth/auth.service';
import { BusinessProfileService } from '../../../feature/business/business-profile.service';
import { BusinessCollection } from '../../../feature/firebase/business-collection';
import {
	dayOf,
	daysAgo,
	expectedCash,
	round2,
	shiftTotals,
	timeOf,
	type LiveReceipt,
	type LiveShift,
} from '../../../feature/sales/sales.model';
import { SessionService } from '../../../feature/session/session.service';
import { CrmShellComponent } from '../../../layouts/crm-shell/crm-shell.component';
import { inputNumber, inputValue, money } from '../../../shared/format';
import { printArea } from '../../../shared/print';

/**
 * Live shift (P-09, L-02): open with a float, cash in and out, X report during the shift, close with
 * a cash count and a Z report. Totals come from the receipts of the shift. The Z report is not
 * fiscal until PRRO is connected (CRM.md → PRRO).
 */
@Component({
	imports: [CrmShellComponent, TranslateDirective],
	templateUrl: './shift-live.component.html',
	host: { ngSkipHydration: 'true' },
})
export class ShiftLiveComponent {
	private readonly _document = inject(DOCUMENT);
	private readonly _session = inject(SessionService);
	private readonly _auth = inject(AuthService);
	protected readonly business = inject(BusinessProfileService);

	protected readonly money = money;
	protected readonly timeOf = timeOf;
	protected readonly inputNumber = inputNumber;
	protected readonly inputValue = inputValue;

	protected readonly openShifts = new BusinessCollection<LiveShift>('shifts');
	protected readonly recent = new BusinessCollection<LiveShift>('shifts', (a, b) => b.openedAt - a.openedAt);
	protected readonly receipts = new BusinessCollection<LiveReceipt>('receipts');

	protected readonly shift = computed(() => this.openShifts.items()[0] ?? null);
	protected readonly closedShifts = computed(() => this.recent.items().filter((shift) => shift.status === 'closed'));
	protected readonly totals = computed(() => {
		const shift = this.shift();
		return shift ? shiftTotals(shift.id, this.receipts.items()) : null;
	});
	protected readonly expected = computed(() => {
		const shift = this.shift();
		const totals = this.totals();
		return shift && totals ? expectedCash(shift, totals) : 0;
	});

	protected readonly float = signal<number | null>(null);
	protected readonly moveAmount = signal<number | null>(null);
	protected readonly moveNote = signal('');
	protected readonly counted = signal<number | null>(null);
	protected readonly difference = computed(() => {
		const counted = this.counted();
		return counted === null ? null : round2(counted - this.expected());
	});
	/** The report on screen for printing: the open shift (X) or a closed one (Z). */
	protected readonly report = signal<LiveShift | null>(null);

	constructor() {
		const browser = isPlatformBrowser(inject(PLATFORM_ID));
		effect(() => {
			const businessId = this._session.businessId();
			if (!browser || !businessId) return;

			void this.business.load(businessId);
			void this.openShifts.watch(businessId, (fs) => [fs.where('status', '==', 'open'), fs.limit(1)], 'open');
			const from = daysAgo(14);
			void this.recent.watch(businessId, (fs) => [fs.where('day', '>=', from)], from);
		});
		effect(() => {
			const businessId = this._session.businessId();
			const from = this.shift()?.day ?? dayOf();
			if (browser && businessId) void this.receipts.watch(businessId, (fs) => [fs.where('day', '>=', from)], from);
		});
		inject(DestroyRef).onDestroy(() => [this.openShifts, this.recent, this.receipts].forEach((list) => list.stop()));
	}

	protected openShift() {
		const user = this._auth.member();
		if (this.shift() || this.float() === null) return;

		const now = Date.now();
		void this.openShifts.add({
			status: 'open',
			day: dayOf(now),
			openedAt: now,
			openedBy: user?.uid ?? '',
			openedByName: user?.displayName ?? user?.email ?? '',
			float: round2(this.float() ?? 0),
			moves: [],
		});
		this.float.set(null);
	}

	protected addMove(direction: 1 | -1) {
		const shift = this.shift();
		const amount = this.moveAmount();
		if (!shift || !amount || amount <= 0) return;

		void this.openShifts.update(shift.id, {
			moves: [
				...shift.moves,
				{ at: Date.now(), amount: round2(amount * direction), note: this.moveNote().trim(), by: this._auth.member()?.uid ?? '' },
			],
		});
		this.moveAmount.set(null);
		this.moveNote.set('');
	}

	protected printX() {
		this.report.set(this.shift());
		setTimeout(() => printArea(this._document));
	}

	protected close() {
		const shift = this.shift();
		const totals = this.totals();
		const counted = this.counted();
		if (!shift || !totals || counted === null) return;

		const user = this._auth.member();
		const closed: Partial<LiveShift> = {
			status: 'closed',
			closedAt: Date.now(),
			closedByName: user?.displayName ?? user?.email ?? '',
			counted: round2(counted),
			expected: this.expected(),
			totals,
		};
		void this.openShifts.update(shift.id, closed);
		this.report.set({ ...shift, ...closed });
		this.counted.set(null);
	}

	protected printReport(shift: LiveShift) {
		this.report.set(shift);
		setTimeout(() => printArea(this._document));
	}

	/** Totals of a report: stored for a closed shift, live for the open one. */
	protected reportTotals(shift: LiveShift) {
		return shift.totals ?? shiftTotals(shift.id, this.receipts.items());
	}
}
