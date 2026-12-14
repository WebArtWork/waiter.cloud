import { tr } from './i18n';
import { getDemoPlan, planIncludes, type Plan } from './plan';

/** Roles of a business member (CRM.md → Roles). */
export type Role = 'owner' | 'manager' | 'cashier' | 'kitchen' | 'accountant';

export const ROLES: Role[] = ['owner', 'manager', 'cashier', 'kitchen', 'accountant'];

export const ROLE_LABEL: Record<Role, string> = {
	owner: tr('Owner'),
	manager: tr('Manager'),
	cashier: tr('Cashier / barista'),
	kitchen: tr('Kitchen / bar screen'),
	accountant: tr('Accountant'),
};

export const ROLE_SUMMARY: Record<Role, string> = {
	owner: tr('Everything, including legal setup and billing'),
	manager: tr('Daily operations, menu, stock and staff'),
	cashier: tr('Till, orders, shift and receipts'),
	kitchen: tr('Order screen for the bar or kitchen'),
	accountant: tr('Reports, tax records and receipts'),
};

export interface PageInfo {
	key: string;
	label: string;
	icon: string;
}

/** Every CRM page in navigation order. */
export const PAGES: PageInfo[] = [
	{ key: 'dashboard', label: tr('Dashboard'), icon: 'space_dashboard' },
	{ key: 'pos', label: tr('Till'), icon: 'point_of_sale' },
	{ key: 'orders', label: tr('Orders'), icon: 'list_alt' },
	{ key: 'shift', label: tr('Shift'), icon: 'schedule' },
	{ key: 'receipts', label: tr('Receipts'), icon: 'receipt_long' },
	{ key: 'menu', label: tr('Menu'), icon: 'restaurant_menu' },
	{ key: 'stock', label: tr('Stock'), icon: 'inventory_2' },
	{ key: 'staff', label: tr('Staff'), icon: 'badge' },
	{ key: 'finance', label: tr('Money'), icon: 'account_balance_wallet' },
	{ key: 'reports', label: tr('Reports'), icon: 'bar_chart' },
	{ key: 'guests', label: tr('Guests'), icon: 'loyalty' },
	{ key: 'channels', label: tr('Guest channels'), icon: 'qr_code_2' },
	{ key: 'settings', label: tr('Settings'), icon: 'settings' },
];

export const PAGE_BY_KEY: Record<string, PageInfo> = Object.fromEntries(
	PAGES.map((page) => [page.key, page]),
);

export const ROLE_PAGES: Record<Role, string[]> = {
	owner: PAGES.map((page) => page.key),
	manager: PAGES.map((page) => page.key),
	cashier: ['pos', 'orders', 'shift', 'receipts', 'menu', 'stock', 'staff'],
	kitchen: ['orders'],
	accountant: ['reports', 'receipts', 'finance'],
};

export const ROLE_HOME: Record<Role, string> = {
	owner: 'dashboard',
	manager: 'dashboard',
	cashier: 'pos',
	kitchen: 'orders',
	accountant: 'reports',
};

/** Phone bottom navigation; the rest of the role's pages go under "More". */
export const ROLE_NAV: Record<Role, string[]> = {
	owner: ['dashboard', 'pos', 'orders', 'reports'],
	manager: ['dashboard', 'pos', 'orders', 'stock'],
	cashier: ['pos', 'orders', 'shift', 'receipts'],
	kitchen: ['orders'],
	accountant: ['reports', 'receipts', 'finance'],
};

/**
 * Pages backed by real Firestore data (CRM.md → Product shape). A signed-in business sees only these;
 * every other page stays demo only until it is wired to Firestore. Add a path when it goes live.
 */
export const LIVE_PAGES: string[] = [
	'dashboard',
	'pos',
	'orders',
	'shift',
	'receipts',
	'menu',
	'stock',
	'staff',
	'finance',
	'reports',
	'guests',
	'channels',
	'settings',
];

/** Shell pages every role opens, in the demo and live. */
export const SHELL_PAGES = ['profile'];

/** Action authority, separate from page visibility. */
export type Capability =
	| 'discount'
	| 'refund'
	| 'editMenu'
	| 'stopList'
	| 'editStock'
	| 'countStock'
	| 'manageStaff'
	| 'viewMoney'
	| 'legalSetup'
	| 'deviceSetup';

const CAPABILITIES: Record<Capability, Role[]> = {
	discount: ['owner', 'manager'],
	refund: ['owner', 'manager'],
	editMenu: ['owner', 'manager'],
	stopList: ['owner', 'manager', 'cashier'],
	editStock: ['owner', 'manager'],
	countStock: ['owner', 'manager', 'cashier'],
	manageStaff: ['owner', 'manager'],
	viewMoney: ['owner', 'manager', 'accountant'],
	legalSetup: ['owner'],
	deviceSetup: ['owner', 'manager'],
};

export function can(role: Role | null, capability: Capability): boolean {
	return !!role && CAPABILITIES[capability].includes(role);
}

export function canCurrent(capability: Capability): boolean {
	return can(getSessionRole(), capability);
}

export function isPageAllowed(role: Role, page: string): boolean {
	return SHELL_PAGES.includes(page) || ROLE_PAGES[role].includes(page);
}

/** Role and plan together; live businesses have no plan limits yet. */
export function isPageAvailable(role: Role, plan: Plan | null, page: string): boolean {
	return isPageAllowed(role, page) && (!plan || SHELL_PAGES.includes(page) || planIncludes(plan, page));
}

/** Home page for a role: in a live session the first live page it may open. */
export function defaultPageFor(role: Role, plan: Plan | null = getDemoPlan()): string | null {
	if (isLiveSession()) {
		return LIVE_PAGES.includes(ROLE_HOME[role])
			? ROLE_HOME[role]
			: (ROLE_PAGES[role].find((page) => LIVE_PAGES.includes(page)) ?? 'profile');
	}

	if (plan && planIncludes(plan, ROLE_HOME[role])) {
		return ROLE_HOME[role];
	}

	return ROLE_PAGES[role].find((page) => !plan || planIncludes(plan, page)) ?? null;
}

/** localStorage in the browser; null during prerender (Node has its own, unused here). */
export function browserStorage(): Storage | null {
	return typeof document === 'undefined' ? null : localStorage;
}

// ---------- session storage (browser only; every function is safe during prerender) ----------

const DEMO_ROLE_KEY = 'waiter_demo_role';
const LIVE_KEY = 'waiter_live';

export interface LiveSession {
	businessId: string;
	businessName: string;
	role: Role;
}

export function getDemoRole(): Role | null {
	try {
		const stored = browserStorage()?.getItem(DEMO_ROLE_KEY);
		return stored && stored in ROLE_LABEL ? (stored as Role) : null;
	} catch {
		return null;
	}
}

export function setDemoRole(role: Role | null): void {
	try {
		if (role) browserStorage()?.setItem(DEMO_ROLE_KEY, role);
		else browserStorage()?.removeItem(DEMO_ROLE_KEY);
	} catch {
		/* storage blocked */
	}
}

export function getLiveSession(): LiveSession | null {
	try {
		const stored = JSON.parse(browserStorage()?.getItem(LIVE_KEY) ?? 'null') as LiveSession | null;
		return stored?.businessId && stored.role in ROLE_LABEL ? stored : null;
	} catch {
		return null;
	}
}

export function setLiveSession(session: LiveSession | null): void {
	try {
		if (session) browserStorage()?.setItem(LIVE_KEY, JSON.stringify(session));
		else browserStorage()?.removeItem(LIVE_KEY);
	} catch {
		/* storage blocked */
	}
}

/** True for a real, Firebase-signed-in business member; false in the demo. */
export function isLiveSession(): boolean {
	return getLiveSession() !== null;
}

/** A real session takes priority over a leftover demo pick. */
export function getSessionRole(): Role | null {
	return getLiveSession()?.role ?? getDemoRole();
}
