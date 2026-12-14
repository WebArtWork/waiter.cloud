import { NgOptimizedImage } from '@angular/common';
import { Component, effect, inject, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { TranslateDirective } from '@wawjs/ngx-translate';
import { AuthService } from '../../../feature/auth/auth.service';
import { BusinessService, type Membership } from '../../../feature/business/business.service';
import { PreferencesComponent } from '../../../shared/preferences/preferences.component';
import { defaultPageFor, ROLE_LABEL } from '../../../shared/role';

/** Google sign in (with language and theme), then the business to work in (or the setup wizard when there is none). */
@Component({
	imports: [NgOptimizedImage, PreferencesComponent, RouterLink, TranslateDirective],
	templateUrl: './login.component.html',
	host: { ngSkipHydration: 'true' },
})
export class LoginComponent {
	private readonly _router = inject(Router);
	protected readonly auth = inject(AuthService);
	protected readonly business = inject(BusinessService);
	protected readonly roleLabel = ROLE_LABEL;
	protected readonly choices = signal<Membership[]>([]);
	protected readonly loading = signal(false);
	protected readonly loadError = signal('');

	constructor() {
		effect(() => {
			const user = this.auth.member();
			if (user) void this._continue();
		});
	}

	protected signIn() {
		void this.auth.signInWithGoogle();
	}

	protected open(membership: Membership) {
		this.business.select(membership);
		void this._router.navigateByUrl('/' + (defaultPageFor(membership.role) ?? 'profile'));
	}

	private async _continue() {
		const user = this.auth.member();
		if (!user || this.loading()) return;

		this.loading.set(true);
		this.loadError.set('');

		try {
			const memberships = await this.business.load(user);

			if (memberships.length === 1) this.open(memberships[0]);
			else if (!memberships.length) void this._router.navigateByUrl('/onboarding');
			else this.choices.set(memberships);
		} catch {
			this.loadError.set('Could not load your businesses. Please try again.');
		} finally {
			this.loading.set(false);
		}
	}
}
