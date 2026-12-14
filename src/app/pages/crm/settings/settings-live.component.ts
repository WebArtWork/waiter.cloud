import { isPlatformBrowser } from '@angular/common';
import { Component, effect, inject, PLATFORM_ID, signal } from '@angular/core';
import { disabled, form, FormField, required } from '@angular/forms/signals';
import { TranslateDirective } from '@wawjs/ngx-translate';
import { getDb } from '../../../feature/firebase/firebase-app';
import { SessionService } from '../../../feature/session/session.service';
import { CrmShellComponent } from '../../../layouts/crm-shell/crm-shell.component';
import { canCurrent } from '../../../shared/role';

interface BusinessForm {
	name: string;
	legalName: string;
	legalType: 'fop' | 'llc';
	taxId: string;
	taxGroup: string;
}

/** Live settings (F-02, L-06): business name and legal details on `businesses/{id}`. Owner edits. */
@Component({
	imports: [CrmShellComponent, TranslateDirective, FormField],
	templateUrl: './settings-live.component.html',
	host: { ngSkipHydration: 'true' },
})
export class SettingsLiveComponent {
	protected readonly session = inject(SessionService);
	protected readonly canEdit = canCurrent('legalSetup');

	protected readonly subdomain = signal('');
	protected readonly loading = signal(true);
	protected readonly saving = signal(false);
	protected readonly message = signal('');
	protected readonly model = signal<BusinessForm>({ name: '', legalName: '', legalType: 'fop', taxId: '', taxGroup: '3' });
	protected readonly settingsForm = form(this.model, (path) => {
		required(path.name);
		disabled(path, () => !this.canEdit);
	});

	constructor() {
		const browser = isPlatformBrowser(inject(PLATFORM_ID));
		effect(() => {
			const businessId = this.session.businessId();
			if (browser && businessId) void this._load(businessId);
		});
	}

	protected async save() {
		const businessId = this.session.businessId();
		if (!businessId || !this.canEdit || this.settingsForm().invalid()) return;

		this.saving.set(true);
		this.message.set('');
		try {
			const [db, fs] = await Promise.all([getDb(), import('firebase/firestore')]);
			await fs.updateDoc(fs.doc(db, 'businesses', businessId), { ...this.model() });
			this.message.set('Saved.');
		} catch {
			this.message.set('Could not save changes. Please try again.');
		} finally {
			this.saving.set(false);
		}
	}

	private async _load(businessId: string) {
		try {
			const [db, fs] = await Promise.all([getDb(), import('firebase/firestore')]);
			const snapshot = await fs.getDoc(fs.doc(db, 'businesses', businessId));
			const data = snapshot.data() ?? {};

			this.subdomain.set((data['subdomain'] as string) ?? '');
			this.model.set({
				name: (data['name'] as string) ?? '',
				legalName: (data['legalName'] as string) ?? '',
				legalType: (data['legalType'] as 'fop' | 'llc') ?? 'fop',
				taxId: (data['taxId'] as string) ?? '',
				taxGroup: (data['taxGroup'] as string) ?? '3',
			});
		} catch {
			this.message.set('Could not load data.');
		} finally {
			this.loading.set(false);
		}
	}
}
