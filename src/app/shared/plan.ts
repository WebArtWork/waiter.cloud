import { tr } from './i18n';
import { browserStorage, type Role } from './role';

/** A business-level switch for what the business has paid for (CRM.md → Decisions, 7). */
export type Plan = 'free' | 'start' | 'pro';

export interface PlanInfo {
	key: Plan;
	name: string;
	/** Placeholder until prices are decided (CRM.md → Open questions). */
	price: string;
	summary: string;
}

export const PLAN_ORDER: Plan[] = ['free', 'start', 'pro'];

export const PLANS: Record<Plan, PlanInfo> = {
	free: {
		key: 'free',
		name: 'Free',
		price: tr('Free'),
		summary: tr('QR menu, website, online orders and the menu'),
	},
	start: {
		key: 'start',
		name: 'Start',
		price: tr('690 ₴ / month'),
		summary: tr('Adds the till, shifts, receipts, dashboard and loyalty'),
	},
	pro: {
		key: 'pro',
		name: 'Pro',
		price: tr('1 290 ₴ / month'),
		summary: tr('Adds stock, money and reports with tax records'),
	},
};

/** Pages each plan adds on top of the previous one. */
const PLAN_ADDS: Record<Plan, string[]> = {
	free: ['menu', 'orders', 'channels', 'staff', 'settings'],
	start: ['dashboard', 'pos', 'shift', 'receipts', 'guests'],
	pro: ['stock', 'finance', 'reports'],
};

export function planPages(plan: Plan): string[] {
	return PLAN_ORDER.slice(0, PLAN_ORDER.indexOf(plan) + 1).flatMap((key) => PLAN_ADDS[key]);
}

export function planIncludes(plan: Plan, page: string): boolean {
	return planPages(plan).includes(page);
}

/** The first plan that has the page, for "Pro" tags on locked pages. */
export function planFor(page: string): Plan | null {
	return PLAN_ORDER.find((plan) => PLAN_ADDS[plan].includes(page)) ?? null;
}

export const PLAN_ROLES: Record<Plan, Role[]> = {
	free: ['owner', 'manager', 'kitchen'],
	start: ['owner', 'manager', 'cashier', 'kitchen'],
	pro: ['owner', 'manager', 'cashier', 'kitchen', 'accountant'],
};

const PLAN_KEY = 'waiter_demo_plan';

export function getDemoPlan(): Plan {
	try {
		const stored = browserStorage()?.getItem(PLAN_KEY);
		return stored && stored in PLANS ? (stored as Plan) : 'pro';
	} catch {
		return 'pro';
	}
}

export function setDemoPlan(plan: Plan): void {
	try {
		browserStorage()?.setItem(PLAN_KEY, plan);
	} catch {
		/* storage blocked: the demo falls back to Pro */
	}
}
