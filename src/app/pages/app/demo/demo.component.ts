import { NgOptimizedImage } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { TranslateDirective } from '@wawjs/ngx-translate';
import { DEMO_BUSINESS, SessionService } from '../../../feature/session/session.service';
import { getDemoPlan, PLAN_ORDER, PLAN_ROLES, PLANS, type Plan } from '../../../shared/plan';
import { defaultPageFor, ROLE_LABEL, ROLE_SUMMARY, ROLES, type Role } from '../../../shared/role';

const ROLE_ICON: Record<Role, string> = {
	owner: 'storefront',
	manager: 'manage_accounts',
	cashier: 'point_of_sale',
	kitchen: 'coffee_maker',
	accountant: 'calculate',
};

/** Pick a role and plan, then walk through the seeded coffee shop (CRM.md → Product shape). */
@Component({
	imports: [NgOptimizedImage, RouterLink, TranslateDirective],
	templateUrl: './demo.component.html',
	host: { ngSkipHydration: 'true' },
})
export class DemoComponent {
	private readonly _router = inject(Router);
	private readonly _session = inject(SessionService);

	protected readonly business = DEMO_BUSINESS;
	protected readonly plans = PLAN_ORDER.map((key) => PLANS[key]);
	protected readonly roles = ROLES.map((role) => ({
		key: role,
		label: ROLE_LABEL[role],
		summary: ROLE_SUMMARY[role],
		icon: ROLE_ICON[role],
	}));
	protected readonly plan = signal<Plan>(getDemoPlan());

	protected roleOnPlan(role: Role) {
		return PLAN_ROLES[this.plan()].includes(role);
	}

	protected enter(role: Role) {
		if (!this.roleOnPlan(role)) return;

		this._session.startDemo(role, this.plan());
		void this._router.navigateByUrl('/' + (defaultPageFor(role, this.plan()) ?? 'demo'));
	}
}
