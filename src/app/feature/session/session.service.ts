import { isPlatformBrowser } from '@angular/common';
import { PLATFORM_ID, Service, computed, inject, signal } from '@angular/core';
import { getDemoPlan, setDemoPlan, type Plan } from '../../shared/plan';
import {
	getDemoRole,
	getLiveSession,
	setDemoRole,
	setLiveSession,
	type LiveSession,
	type Role,
} from '../../shared/role';

/** Demo business shown to visitors (CRM.md → Open questions: demo data is English). */
export const DEMO_BUSINESS = { name: 'Bean There', place: 'Khreshchatyk 12, Kyiv' };

/**
 * Who is looking at the CRM right now, as signals for the shell and pages: a live business member
 * or a demo visitor with a role and plan. Storage keys live in `shared/role.ts` and `shared/plan.ts`
 * so route guards can read them synchronously.
 */
@Service()
export class SessionService {
	private readonly _browser = isPlatformBrowser(inject(PLATFORM_ID));

	readonly live = signal<LiveSession | null>(null);
	readonly demoRole = signal<Role | null>(null);
	readonly demoPlan = signal<Plan>('pro');

	readonly isLive = computed(() => !!this.live());
	/** Prerender has no session: it renders the owner's demo. */
	readonly role = computed<Role>(() => this.live()?.role ?? this.demoRole() ?? 'owner');
	readonly plan = computed<Plan | null>(() => (this.live() ? null : this.demoPlan()));
	readonly businessName = computed(() => this.live()?.businessName ?? DEMO_BUSINESS.name);
	readonly businessId = computed(() => this.live()?.businessId ?? null);

	constructor() {
		this.refresh();
	}

	refresh() {
		if (!this._browser) return;

		this.live.set(getLiveSession());
		this.demoRole.set(getDemoRole());
		this.demoPlan.set(getDemoPlan());
	}

	startDemo(role: Role, plan: Plan) {
		setLiveSession(null);
		setDemoRole(role);
		setDemoPlan(plan);
		this.refresh();
	}

	startLive(session: LiveSession) {
		setDemoRole(null);
		setLiveSession(session);
		this.refresh();
	}

	clear() {
		setLiveSession(null);
		setDemoRole(null);
		this.refresh();
	}
}
