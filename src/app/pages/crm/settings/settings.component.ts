import { Component, inject } from '@angular/core';
import { TranslateDirective } from '@wawjs/ngx-translate';
import { LEGAL } from '../../../feature/demo/demo-data';
import { DEMO_BUSINESS, SessionService } from '../../../feature/session/session.service';
import { CrmShellComponent } from '../../../layouts/crm-shell/crm-shell.component';
import { PLAN_ORDER, PLANS } from '../../../shared/plan';
import { canCurrent } from '../../../shared/role';

/** Demo settings (F-02..F-06, L-06): business and legal details, location, payments, plan, devices. */
@Component({
	imports: [CrmShellComponent, TranslateDirective],
	templateUrl: './settings.component.html',
	host: { ngSkipHydration: 'true' },
})
export class SettingsComponent {
	protected readonly session = inject(SessionService);
	protected readonly business = DEMO_BUSINESS;
	protected readonly legal = LEGAL;
	protected readonly canLegal = canCurrent('legalSetup');
	protected readonly plans = PLAN_ORDER.map((key) => PLANS[key]);
}
