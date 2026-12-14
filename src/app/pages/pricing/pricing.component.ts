import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslateDirective } from '@wawjs/ngx-translate';
import { companyProfile } from '../../feature/company/company.data';
import { PLAN_ORDER, PLANS, type Plan } from '../../shared/plan';
import { FEATURE_GROUPS, LATER_FEATURES } from './pricing.data';

/** Public pricing: the three plans and the features each one opens. */
@Component({
	imports: [RouterLink, TranslateDirective],
	templateUrl: './pricing.component.html',
})
export class PricingComponent {
	protected readonly plans = PLAN_ORDER.map((key) => PLANS[key]);
	protected readonly groups = FEATURE_GROUPS;
	protected readonly later = LATER_FEATURES;
	protected readonly earlyAccessHref = `mailto:${companyProfile.email}?subject=Waiter%20Cloud%20early%20access`;

	protected includes(featurePlan: Plan, plan: Plan): boolean {
		return PLAN_ORDER.indexOf(plan) >= PLAN_ORDER.indexOf(featurePlan);
	}
}
