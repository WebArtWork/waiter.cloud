import { tr } from '../../shared/i18n';
import type { Plan } from '../../shared/plan';

export interface PlanFeature {
	text: string;
	/** The first plan that has it; every plan after it has it too. */
	plan: Plan;
}

export interface FeatureGroup {
	icon: string;
	title: string;
	features: PlanFeature[];
}

/** What each plan opens, grouped like the product (matches PLAN_ADDS in `shared/plan.ts`). */
export const FEATURE_GROUPS: FeatureGroup[] = [
	{
		icon: 'qr_code_2',
		title: tr('For guests'),
		features: [
			{ text: tr('QR menu that opens without an app'), plan: 'free' },
			{ text: tr('Menu website on your own subdomain'), plan: 'free' },
			{ text: tr('Online orders from the table and for pickup'), plan: 'free' },
			{ text: tr('Review page for guests'), plan: 'free' },
			{ text: tr('Loyalty: stamp card, points and promo codes'), plan: 'start' },
		],
	},
	{
		icon: 'point_of_sale',
		title: tr('At the counter'),
		features: [
			{ text: tr('Menu with categories, prices and a stop list'), plan: 'free' },
			{ text: tr('Order list for baristas and the kitchen'), plan: 'free' },
			{ text: tr('Cashier (POS) on a tablet or phone'), plan: 'start' },
			{ text: tr('Fiscal receipts, refunds and reprints'), plan: 'start' },
			{ text: tr('Shift opening and closing with X and Z reports'), plan: 'start' },
			{ text: tr('Owner dashboard for the day'), plan: 'start' },
		],
	},
	{
		icon: 'inventory_2',
		title: tr('Back office'),
		features: [
			{ text: tr('Staff invites and roles'), plan: 'free' },
			{ text: tr('Stock, recipes and food cost'), plan: 'pro' },
			{ text: tr('Write-offs and stocktaking'), plan: 'pro' },
			{ text: tr('Cash in the till and expenses'), plan: 'pro' },
		],
	},
	{
		icon: 'gavel',
		title: tr('Reports and legal'),
		features: [
			{ text: tr('Sales, profit and product reports'), plan: 'pro' },
			{ text: tr('Income ledger for sole proprietors (FOP)'), plan: 'pro' },
			{ text: tr('Exports for your accountant'), plan: 'pro' },
		],
	},
];

/** Planned for later milestones (docs/roadmap.md); not part of any plan yet. */
export const LATER_FEATURES: string[] = [
	tr('Own delivery and courier services'),
	tr('Orders from delivery platforms in one place'),
	tr('Table booking'),
	tr('Floor plan and waiter mode'),
	tr('Email and SMS campaigns'),
	tr('Happy hours and 1+1 offers'),
	tr('Chains with many locations'),
	tr('Branded guest app'),
];
