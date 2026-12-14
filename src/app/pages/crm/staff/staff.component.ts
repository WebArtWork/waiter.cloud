import { Component, computed, signal } from '@angular/core';
import { TranslateDirective } from '@wawjs/ngx-translate';
import {
	AUDIT_LOG,
	MEMBERS,
	RECEIPTS,
	SCHEDULE,
	TIME_CLOCK,
	receiptTotal,
	type Member,
} from '../../../feature/demo/demo-data';
import { CrmShellComponent } from '../../../layouts/crm-shell/crm-shell.component';
import { inputValue, money, sum } from '../../../shared/format';
import { tr } from '../../../shared/i18n';
import { canCurrent, ROLE_LABEL, type Role } from '../../../shared/role';

type Tab = 'team' | 'schedule' | 'clock' | 'payroll' | 'log';

/** Demo staff (S-01..S-05): team and roles, invites, schedule, time clock, payroll, audit log. */
@Component({
	imports: [CrmShellComponent, TranslateDirective],
	templateUrl: './staff.component.html',
	host: { ngSkipHydration: 'true' },
})
export class StaffComponent {
	protected readonly money = money;
	protected readonly inputValue = inputValue;
	protected readonly roleLabel = ROLE_LABEL;
	protected readonly canManage = canCurrent('manageStaff');
	protected readonly days = [tr('Mon'), tr('Tue'), tr('Wed'), tr('Thu'), tr('Fri'), tr('Sat'), tr('Sun')];
	protected readonly schedule = SCHEDULE;
	protected readonly clock = TIME_CLOCK;
	protected readonly log = AUDIT_LOG;
	protected readonly tabs: { key: Tab; label: string }[] = [
		{ key: 'team', label: tr('Team') },
		{ key: 'schedule', label: tr('Schedule') },
		{ key: 'clock', label: tr('Time clock') },
		{ key: 'payroll', label: tr('Payroll') },
		{ key: 'log', label: tr('Activity log') },
	];
	protected readonly inviteRoles: Role[] = ['manager', 'cashier', 'kitchen', 'accountant'];

	protected readonly tab = signal<Tab>('team');
	protected readonly members = signal<Member[]>(MEMBERS.map((member) => ({ ...member })));
	protected readonly inviteEmail = signal('');
	protected readonly inviteRole = signal<Role>('cashier');
	protected readonly scheduled = computed(() => this.members().filter((member) => this.schedule[member.id]));

	private readonly _sales = sum(RECEIPTS.filter((receipt) => !receipt.refunded), receiptTotal) * 22;
	/** December payroll: hours from the schedule times the rate, plus a share of sales. */
	protected readonly payroll = computed(() =>
		this.members()
			.filter((member) => member.rate)
			.map((member) => {
				const hours = (this.schedule[member.id] ?? []).filter(Boolean).length * 8 * 2;
				const base = hours * member.rate;
				const bonus = (this._sales * member.salesPercent) / 100 / 3;
				return { member, hours, base, bonus, total: base + bonus };
			}),
	);

	protected invite() {
		const email = this.inviteEmail().trim().toLowerCase();
		if (!/^\S+@\S+\.\S+$/.test(email)) return;

		this.members.update((list) => [
			...list,
			{ id: email, name: email, email, role: this.inviteRole(), rate: 0, salesPercent: 0, status: 'invited' },
		]);
		this.inviteEmail.set('');
	}

	protected setRole(event: Event) {
		this.inviteRole.set(inputValue(event) as Role);
	}
}
