import { Component, computed, inject } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { LanguageService, TranslateDirective, TranslateService } from '@wawjs/ngx-translate';
import { ThemeService } from '@wawjs/ngx-ui';
import { AuthService } from '../../../feature/auth/auth.service';
import { BusinessService } from '../../../feature/business/business.service';
import { SessionService } from '../../../feature/session/session.service';
import { CrmShellComponent } from '../../../layouts/crm-shell/crm-shell.component';
import { ROLE_LABEL } from '../../../shared/role';

/** Profile (F-01): who is signed in, language, theme, switch business, sign out or leave the demo. */
@Component({
	imports: [CrmShellComponent, RouterLink, TranslateDirective],
	templateUrl: './profile.component.html',
	host: { ngSkipHydration: 'true' },
})
export class ProfileComponent {
	private readonly _router = inject(Router);
	private readonly _translate = inject(TranslateService);
	private readonly _language = inject(LanguageService);
	private readonly _theme = inject(ThemeService);
	protected readonly auth = inject(AuthService);
	protected readonly business = inject(BusinessService);
	protected readonly session = inject(SessionService);

	protected readonly roleLabel = computed(() => ROLE_LABEL[this.session.role()]);
	protected readonly language = this._language.language;
	protected readonly mode = this._theme.mode;

	protected setLanguage(language: 'en' | 'ua') {
		void this._translate.setLanguage(language);
	}

	protected setMode(mode: 'light' | 'dark') {
		this._theme.setMode(mode);
	}

	protected async leave() {
		const live = this.session.isLive();
		this.session.clear();

		if (live) await this.auth.signOut();

		void this._router.navigateByUrl(live ? '/login' : '/demo');
	}
}
