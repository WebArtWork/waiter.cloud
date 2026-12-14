import { NgOptimizedImage } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import { form, FormField, pattern, required } from '@angular/forms/signals';
import { Router, RouterLink } from '@angular/router';
import { TranslateDirective } from '@wawjs/ngx-translate';
import { AuthService } from '../../../feature/auth/auth.service';
import { BusinessService } from '../../../feature/business/business.service';
import { tr } from '../../../shared/i18n';
import { slugify } from '../../../shared/format';

interface BusinessForm {
	name: string;
	subdomain: string;
	legalType: 'fop' | 'llc';
	taxId: string;
	address: string;
}

/**
 * Setup wizard (F-02, F-03, B-02). Signed out it shows the steps; signed in with Google it creates
 * the business, the owner membership, the subdomain and the first location in Firestore.
 */
@Component({
	imports: [NgOptimizedImage, RouterLink, TranslateDirective, FormField],
	templateUrl: './onboarding.component.html',
	host: { ngSkipHydration: 'true' },
})
export class OnboardingComponent {
	private readonly _router = inject(Router);
	protected readonly auth = inject(AuthService);
	protected readonly business = inject(BusinessService);

	protected readonly steps = [
		{ icon: 'storefront', title: tr('Your business'), text: tr('Name, legal form and tax ID') },
		{ icon: 'language', title: tr('Your address on the web'), text: tr('A free site like name.waiter.cloud') },
		{ icon: 'restaurant_menu', title: tr('Menu'), text: tr('Categories, items and prices') },
		{ icon: 'group_add', title: tr('Team'), text: tr('Invite managers and baristas by email') },
		{ icon: 'point_of_sale', title: tr('First sale'), text: tr('Open the shift and sell at the till') },
	];

	protected readonly model = signal<BusinessForm>({
		name: '',
		subdomain: '',
		legalType: 'fop',
		taxId: '',
		address: '',
	});
	protected readonly form = form(this.model, (path) => {
		required(path.name);
		required(path.subdomain);
		pattern(path.subdomain, /^[a-z0-9]([a-z0-9-]{1,38}[a-z0-9])?$/);
		required(path.address);
	});
	protected readonly saving = signal(false);
	protected readonly showErrors = signal(false);

	protected suggestSubdomain() {
		const value = this.model();
		if (!value.subdomain) this.model.set({ ...value, subdomain: slugify(value.name) });
	}

	protected async save() {
		this.showErrors.set(true);
		if (this.form().invalid() || this.saving()) return;

		this.saving.set(true);
		const created = await this.business.create(this.model());
		this.saving.set(false);

		if (created) void this._router.navigateByUrl('/menu');
	}
}
