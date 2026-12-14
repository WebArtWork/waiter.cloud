import { NgOptimizedImage } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { LanguageService, TranslateDirective, TranslateService } from '@wawjs/ngx-translate';
import { companyProfile } from '../../feature/company/company.data';
import { SessionService } from '../../feature/session/session.service';
import { tr } from '../../shared/i18n';

@Component({
	selector: 'app-topbar',
	imports: [NgOptimizedImage, RouterLink, RouterLinkActive, TranslateDirective],
	templateUrl: './topbar.component.html',
})
export class TopbarComponent {
	private readonly _translateService = inject(TranslateService);
	private readonly _languageService = inject(LanguageService);
	private readonly _session = inject(SessionService);

	protected readonly company = companyProfile;
	protected readonly navLinks = [
		{ label: tr('Pricing'), path: '/pricing' },
		{ label: tr('For your business'), path: '/businesses' },
		{ label: tr('Blog'), path: '/blog' },
	];
	/** The mobile menu below the bar (the links sit inline from the md breakpoint). */
	protected readonly menuOpen = signal(false);
	protected readonly menuLabel = computed(() => {
		this._languageService.language();
		return this._translateService.translate(this.menuOpen() ? tr('Close menu') : tr('Open menu'))();
	});
	/** A live or demo session opens its profile; a visitor goes to sign in (language and theme live on both). */
	private readonly _hasSession = computed(() => this._session.isLive() || !!this._session.demoRole());
	protected readonly profileLink = computed(() => (this._hasSession() ? '/profile' : '/login'));
	protected readonly profileLabel = computed(() => {
		this._languageService.language();
		return this._translateService.translate(this._hasSession() ? 'Profile' : 'Sign in')();
	});
}
