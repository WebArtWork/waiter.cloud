import { isPlatformBrowser } from '@angular/common';
import { Component, computed, DestroyRef, effect, inject, PLATFORM_ID, signal } from '@angular/core';
import { form, FormField, min, required } from '@angular/forms/signals';
import { TranslateDirective } from '@wawjs/ngx-translate';
import { BusinessCollection, type LiveDoc } from '../../../feature/firebase/business-collection';
import { SessionService } from '../../../feature/session/session.service';
import { CrmShellComponent } from '../../../layouts/crm-shell/crm-shell.component';
import { money } from '../../../shared/format';
import { canCurrent } from '../../../shared/role';

interface Category extends LiveDoc {
	name: string;
	order: number;
}

interface Item extends LiveDoc {
	categoryId: string;
	name: string;
	description: string;
	price: number;
	available: boolean;
}

interface ItemForm {
	name: string;
	description: string;
	price: number;
	categoryId: string;
}

/** Live menu (M-01, M-04): categories and items in Firestore, stop list. Recipes come next. */
@Component({
	imports: [CrmShellComponent, TranslateDirective, FormField],
	templateUrl: './menu-live.component.html',
	host: { ngSkipHydration: 'true' },
})
export class MenuLiveComponent {
	private readonly _session = inject(SessionService);

	protected readonly money = money;
	protected readonly canEdit = canCurrent('editMenu');
	protected readonly canStop = canCurrent('stopList');
	protected readonly categories = new BusinessCollection<Category>('menuCategories', (a, b) => a.order - b.order);
	protected readonly items = new BusinessCollection<Item>('menuItems', (a, b) => a.name.localeCompare(b.name));

	protected readonly category = signal('');
	protected readonly activeCategory = computed(() => this.category() || this.categories.items()[0]?.id || '');
	protected readonly visible = computed(() =>
		this.items.items().filter((item) => item.categoryId === this.activeCategory()),
	);
	protected readonly newCategory = signal('');

	protected readonly editingId = signal<string | null>(null);
	protected readonly sheetOpen = signal(false);
	protected readonly model = signal<ItemForm>({ name: '', description: '', price: 0, categoryId: '' });
	protected readonly itemForm = form(this.model, (path) => {
		required(path.name);
		required(path.categoryId);
		min(path.price, 0);
	});

	constructor() {
		const browser = isPlatformBrowser(inject(PLATFORM_ID));
		effect(() => {
			const businessId = this._session.businessId();
			if (browser && businessId) {
				void this.categories.watch(businessId);
				void this.items.watch(businessId);
			}
		});
		inject(DestroyRef).onDestroy(() => {
			this.categories.stop();
			this.items.stop();
		});
	}

	protected setNewCategory(event: Event) {
		this.newCategory.set((event.target as HTMLInputElement).value);
	}

	protected async addCategory() {
		const name = this.newCategory().trim();
		if (!name) return;

		if (await this.categories.add({ name, order: this.categories.items().length })) this.newCategory.set('');
	}

	protected openNew() {
		this.editingId.set(null);
		this.model.set({ name: '', description: '', price: 0, categoryId: this.activeCategory() });
		this.sheetOpen.set(true);
	}

	protected openEdit(item: Item) {
		this.editingId.set(item.id);
		this.model.set({ name: item.name, description: item.description, price: item.price, categoryId: item.categoryId });
		this.sheetOpen.set(true);
	}

	protected async save() {
		if (this.itemForm().invalid()) return;

		const value = { ...this.model(), price: Number(this.model().price) };
		const id = this.editingId();
		const ok = id
			? await this.items.update(id, value)
			: await this.items.add({ ...value, available: true });

		if (ok) this.sheetOpen.set(false);
	}

	protected async remove() {
		const id = this.editingId();
		if (id && (await this.items.remove(id))) this.sheetOpen.set(false);
	}

	protected toggle(item: Item) {
		void this.items.update(item.id, { available: !item.available });
	}
}
