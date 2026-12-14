import { DOCUMENT, isPlatformBrowser } from '@angular/common';
import { Component, computed, effect, inject, PLATFORM_ID } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router, RouterOutlet } from '@angular/router';
import { filter, map } from 'rxjs';
import { CanonicalService } from '@wawjs/ngx-default';
import { LanguageService } from '@wawjs/ngx-translate';
import { ThemeService } from '@wawjs/ngx-ui';
import { environment } from '../environments/environment';
import { CompanySeoService } from './feature/company/company-seo.service';
import { FooterComponent } from './layouts/footer/footer.component';
import { TopbarComponent } from './layouts/topbar/topbar.component';

@Component({
	selector: 'app-root',
	imports: [RouterOutlet, TopbarComponent, FooterComponent],
	template: `
		@if (marketing()) {
			<div class="flex min-h-screen flex-col">
				<app-topbar />
				<main class="flex-1">
					<router-outlet />
				</main>
				<app-footer />
			</div>
		} @else {
			<router-outlet />
		}
	`,
})
export class App {
	private readonly _canonicalService = inject(CanonicalService);
	private readonly _companySeoService = inject(CompanySeoService);
	private readonly _document = inject(DOCUMENT);
	private readonly _languageService = inject(LanguageService);
	private readonly _themeService = inject(ThemeService);
	private readonly _isBrowser = isPlatformBrowser(inject(PLATFORM_ID));
	private readonly _router = inject(Router);
	private readonly _url = toSignal(
		this._router.events.pipe(
			filter((event) => event instanceof NavigationEnd),
			map((event) => event.urlAfterRedirects),
		),
		{ initialValue: this._router.url },
	);
	/** The marketing header and footer wrap public pages; the CRM, demo and guest pages bring their own. */
	protected readonly marketing = computed(() => {
		const path = (this._url() ?? '/').split(/[?#]/)[0].split('/')[1] ?? '';
		return !APP_PATHS.includes(path);
	});

	constructor() {
		this._canonicalService.initialize();
		this._openBusinessSite();
		this._companySeoService.apply();

		// Browser chrome color follows the active mode (not the OS), using the page background.
		effect(() => {
			this._themeService.mode();

			if (!this._isBrowser) {
				return;
			}

			const color = getComputedStyle(this._document.documentElement)
				.getPropertyValue('--c-bg-primary')
				.trim();
			const meta = this._document.querySelector<HTMLMetaElement>('meta[name="theme-color"]');

			if (color && meta) {
				meta.content = color;
			}
		});

		effect(() => {
			const language = this._languageService.language();
			const htmlLang =
				environment.languages.find((item) => item.code === language)?.htmlLang ?? language;

			if (htmlLang) {
				this._document.documentElement.lang = htmlLang;
			}
		});
	}

	/**
	 * `<subdomain>.waiter.cloud` is a business site (CRM.md → Decisions, 8): GitHub Pages serves the
	 * same build for every subdomain, so the home page swaps to that business's menu in the browser.
	 */
	private _openBusinessSite() {
		if (!this._isBrowser) return;

		const host = this._document.location.hostname;
		const match = host.match(/^([a-z0-9-]+)\.waiter\.cloud$/);
		const path = this._document.location.pathname;

		if (match && match[1] !== 'www' && (path === '/' || path === '')) {
			void this._router.navigate(['/m'], { queryParams: { s: match[1] }, skipLocationChange: true });
		}
	}
}

const APP_PATHS = [
	'login',
	'demo',
	'onboarding',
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
	'profile',
	'm',
];
