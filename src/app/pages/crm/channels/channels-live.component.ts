import { isPlatformBrowser } from '@angular/common';
import { Component, computed, effect, inject, PLATFORM_ID, signal } from '@angular/core';
import { form, FormField, max, min } from '@angular/forms/signals';
import { RouterLink } from '@angular/router';
import { TranslateDirective } from '@wawjs/ngx-translate';
import { BusinessProfileService } from '../../../feature/business/business-profile.service';
import { getDb } from '../../../feature/firebase/firebase-app';
import { DEFAULT_SITE, type SiteSettings } from '../../../feature/sales/sales.model';
import { SessionService } from '../../../feature/session/session.service';
import { CrmShellComponent } from '../../../layouts/crm-shell/crm-shell.component';
import { tr } from '../../../shared/i18n';
import { canCurrent } from '../../../shared/role';

interface ChannelForm {
	menu: boolean;
	table: boolean;
	pickup: boolean;
	tables: number;
}

/**
 * Live guest channels (G-01..G-05): the public site settings in `businesses/{id}/public/site`. The
 * rules accept guest orders only on channels switched on here. Online payment and Telegram alerts
 * wait on it.webart.work (CRM.md → Server API).
 */
@Component({
	imports: [CrmShellComponent, RouterLink, TranslateDirective, FormField],
	templateUrl: './channels-live.component.html',
	host: { ngSkipHydration: 'true' },
})
export class ChannelsLiveComponent {
	private readonly _session = inject(SessionService);
	protected readonly business = inject(BusinessProfileService);

	protected readonly canEdit = canCurrent('deviceSetup');
	protected readonly channels: { key: 'menu' | 'table' | 'pickup'; icon: string; label: string; text: string }[] = [
		{ key: 'menu', icon: 'menu_book', label: tr('Online menu'), text: tr('Guests open the menu from a QR code or your link.') },
		{ key: 'table', icon: 'table_restaurant', label: tr('Order from the table'), text: tr('The guest scans the table QR and sends the order to the bar.') },
		{ key: 'pickup', icon: 'shopping_bag', label: tr('Order ahead for pickup'), text: tr('The guest picks a time and pays at the counter when they come.') },
	];

	protected readonly loading = signal(true);
	protected readonly saving = signal(false);
	protected readonly message = signal('');
	protected readonly model = signal<ChannelForm>({ menu: true, table: false, pickup: false, tables: DEFAULT_SITE.tables });
	protected readonly channelForm = form(this.model, (path) => {
		min(path.tables, 0);
		max(path.tables, 200);
	});
	protected readonly site = computed(() => {
		const subdomain = this.business.profile().subdomain;
		return subdomain ? `${subdomain}.waiter.cloud` : '';
	});
	protected readonly guestQuery = computed(() => {
		const subdomain = this.business.profile().subdomain;
		return subdomain ? { s: subdomain } : { b: this._session.businessId() };
	});
	protected readonly tables = computed(() => Array.from({ length: Math.min(200, Number(this.model().tables) || 0) }, (_v, index) => index + 1));

	protected tableQuery(table: number) {
		return { ...this.guestQuery(), t: table };
	}

	constructor() {
		const browser = isPlatformBrowser(inject(PLATFORM_ID));
		effect(() => {
			const businessId = this._session.businessId();
			if (browser && businessId) {
				void this.business.load(businessId);
				void this._load(businessId);
			}
		});
	}

	protected async save() {
		const businessId = this._session.businessId();
		if (!businessId || !this.canEdit || this.channelForm().invalid()) return;

		const value = this.model();
		const profile = this.business.profile();
		const site: SiteSettings = {
			name: profile.name || this._session.businessName(),
			subdomain: profile.subdomain,
			tables: Number(value.tables),
			channels: { menu: value.menu, table: value.table, pickup: value.pickup },
		};

		this.saving.set(true);
		this.message.set('');
		try {
			const [db, fs] = await Promise.all([getDb(), import('firebase/firestore')]);
			await fs.setDoc(fs.doc(db, 'businesses', businessId, 'public', 'site'), site);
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
			const snapshot = await fs.getDoc(fs.doc(db, 'businesses', businessId, 'public', 'site'));
			const site = { ...DEFAULT_SITE, ...(snapshot.data() as Partial<SiteSettings> | undefined) };
			this.model.set({ ...site.channels, tables: site.tables });
		} catch {
			this.message.set('Could not load data.');
		} finally {
			this.loading.set(false);
		}
	}
}
