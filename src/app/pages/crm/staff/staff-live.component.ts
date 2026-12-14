import { isPlatformBrowser } from '@angular/common';
import { Component, computed, DestroyRef, effect, inject, PLATFORM_ID, signal } from '@angular/core';
import { email, form, FormField, required } from '@angular/forms/signals';
import { TranslateDirective } from '@wawjs/ngx-translate';
import { AuthService } from '../../../feature/auth/auth.service';
import { BusinessCollection, type LiveDoc } from '../../../feature/firebase/business-collection';
import { SessionService } from '../../../feature/session/session.service';
import { CrmShellComponent } from '../../../layouts/crm-shell/crm-shell.component';
import { canCurrent, ROLE_LABEL, type Role } from '../../../shared/role';

interface Member extends LiveDoc {
	uid: string;
	name: string;
	email: string;
	role: Role;
}

interface Invite extends LiveDoc {
	email: string;
	role: Role;
	businessName: string;
}

/**
 * Live staff (S-01): members and invites in Firestore. An invite is stored under the email; the
 * person signs in with Google using that email and the login page turns it into a membership.
 */
@Component({
	imports: [CrmShellComponent, TranslateDirective, FormField],
	templateUrl: './staff-live.component.html',
	host: { ngSkipHydration: 'true' },
})
export class StaffLiveComponent {
	private readonly _session = inject(SessionService);
	protected readonly auth = inject(AuthService);

	protected readonly roleLabel = ROLE_LABEL;
	protected readonly canManage = canCurrent('manageStaff');
	protected readonly isOwner = computed(() => this._session.role() === 'owner');
	/** Owners invite any role; managers invite cashiers and the bar screen (firestore.rules). */
	protected readonly inviteRoles = computed<Role[]>(() =>
		this.isOwner() ? ['manager', 'cashier', 'kitchen', 'accountant'] : ['cashier', 'kitchen'],
	);
	protected readonly members = new BusinessCollection<Member>('members', (a, b) => a.name.localeCompare(b.name));
	protected readonly invites = new BusinessCollection<Invite>('invites');

	protected readonly model = signal({ email: '', role: 'cashier' as Role });
	protected readonly inviteForm = form(this.model, (path) => {
		required(path.email);
		email(path.email);
	});
	protected readonly sent = signal(false);

	constructor() {
		const browser = isPlatformBrowser(inject(PLATFORM_ID));
		effect(() => {
			const businessId = this._session.businessId();
			if (browser && businessId) {
				void this.members.watch(businessId);
				if (this.canManage) void this.invites.watch(businessId);
			}
		});
		inject(DestroyRef).onDestroy(() => {
			this.members.stop();
			this.invites.stop();
		});
	}

	protected async invite() {
		if (this.inviteForm().invalid()) return;

		const value = this.model();
		const address = value.email.trim().toLowerCase();
		const ok = await this.invites.set(address, {
			email: address,
			role: value.role,
			businessName: this._session.businessName(),
		});

		if (ok) {
			this.model.set({ email: '', role: value.role });
			this.sent.set(true);
		}
	}

	protected cancel(invite: Invite) {
		void this.invites.remove(invite.id);
	}

	protected changeRole(member: Member, event: Event) {
		void this.members.update(member.id, { role: (event.target as HTMLSelectElement).value as Role });
	}

	protected canEditMember(member: Member) {
		return this.isOwner() && member.role !== 'owner' && member.uid !== this.auth.user()?.uid;
	}
}
