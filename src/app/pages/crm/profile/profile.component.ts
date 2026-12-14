import { Component, computed, inject } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { TranslateDirective } from '@wawjs/ngx-translate';
import { AuthService } from '../../../feature/auth/auth.service';
import { BusinessService } from '../../../feature/business/business.service';
import { SessionService } from '../../../feature/session/session.service';
import { CrmShellComponent } from '../../../layouts/crm-shell/crm-shell.component';
import { PreferencesComponent } from '../../../shared/preferences/preferences.component';
import { ROLE_LABEL } from '../../../shared/role';

/** Profile (F-01): who is signed in, language, theme, switch business, sign out or leave the demo. */
@Component({
	imports: [CrmShellComponent, PreferencesComponent, RouterLink, TranslateDirective],
	templateUrl: './profile.component.html',
	host: { ngSkipHydration: 'true' },
})
export class ProfileComponent {
	private readonly _router = inject(Router);
	protected readonly auth = inject(AuthService);
	protected readonly business = inject(BusinessService);
	protected readonly session = inject(SessionService);

	protected readonly roleLabel = computed(() => ROLE_LABEL[this.session.role()]);

	protected async leave() {
		const live = this.session.isLive();
		this.session.clear();

		if (live) await this.auth.signOut();

		void this._router.navigateByUrl(live ? '/login' : '/demo');
	}
}
