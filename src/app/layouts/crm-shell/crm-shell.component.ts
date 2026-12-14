import { NgOptimizedImage } from '@angular/common';
import { Component, computed, inject, input, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router, RouterLink, RouterLinkActive } from '@angular/router';
import { LanguageService, TranslateDirective, TranslateService } from '@wawjs/ngx-translate';
import { ThemeService } from '@wawjs/ngx-ui';
import { SessionService } from '../../feature/session/session.service';
import { tr } from '../../shared/i18n';
import { planFor, planIncludes, PLANS } from '../../shared/plan';
import {
	LIVE_PAGES,
	PAGE_BY_KEY,
	PAGES,
	ROLE_LABEL,
	ROLE_NAV,
	ROLE_PAGES,
	type PageInfo,
} from '../../shared/role';

interface NavItem extends PageInfo {
	lockedPlan: string | null;
}

/**
 * Layout of every CRM page: sidebar on wide screens, a bottom bar with the role's main pages and a
 * "More" sheet on phones, and the demo, "not live yet" and plan notices (CRM.md → Product shape).
 */
@Component({
	selector: 'app-crm-shell',
	imports: [NgOptimizedImage, RouterLink, RouterLinkActive, TranslateDirective],
	templateUrl: './crm-shell.component.html',
	host: {
		'(document:keydown.escape)': 'moreOpen.set(false)',
	},
})
export class CrmShellComponent {
	private readonly _router = inject(Router);
	private readonly _route = inject(ActivatedRoute);
	private readonly _languageService = inject(LanguageService);
	private readonly _translateService = inject(TranslateService);
	private readonly _themeService = inject(ThemeService);
	protected readonly session = inject(SessionService);

	readonly title = input.required<string>();
	readonly subtitle = input<string>('');

	protected readonly moreOpen = signal(false);
	protected readonly roleLabel = computed(() => ROLE_LABEL[this.session.role()]);
	private readonly _query = toSignal(this._route.queryParamMap);
	protected readonly soonPage = computed(() => {
		const page = this._query()?.get('soon');
		return page ? (PAGE_BY_KEY[page]?.label ?? null) : null;
	});
	protected readonly lockedNotice = computed(() => {
		const page = this._query()?.get('locked');
		const plan = page ? planFor(page) : null;
		return page && plan ? { page: PAGE_BY_KEY[page]?.label ?? page, plan: PLANS[plan].name } : null;
	});

	protected readonly items = computed<NavItem[]>(() => {
		const role = this.session.role();
		const plan = this.session.plan();
		const live = this.session.isLive();

		return PAGES.filter((page) => ROLE_PAGES[role].includes(page.key))
			.filter((page) => !live || LIVE_PAGES.includes(page.key))
			.map((page) => ({
				...page,
				lockedPlan:
					plan && !planIncludes(plan, page.key) ? (PLANS[planFor(page.key) ?? 'pro'].name) : null,
			}));
	});
	protected readonly bottomItems = computed(() => {
		const keys = ROLE_NAV[this.session.role()];
		const items = this.items();
		const preferred = items.filter((item) => keys.includes(item.key));

		return (preferred.length ? preferred : items).slice(0, 4);
	});
	protected readonly moreItems = computed(() => {
		const bottom = this.bottomItems().map((item) => item.key);
		return this.items().filter((item) => !bottom.includes(item.key));
	});
	protected readonly languageLabel = computed(() =>
		this._languageService.language() === 'ua' ? 'English' : 'Українська',
	);
	protected readonly modeLabel = computed(() =>
		this._themeService.mode() === 'dark' ? tr('Light mode') : tr('Dark mode'),
	);

	protected toggleLanguage() {
		void this._translateService.setLanguage(this._languageService.language() === 'ua' ? 'en' : 'ua');
	}

	protected toggleMode() {
		this._themeService.setMode(this._themeService.mode() === 'dark' ? 'light' : 'dark');
	}

	protected exitDemo() {
		this.session.clear();
		this.moreOpen.set(false);
		void this._router.navigateByUrl('/demo');
	}
}
