import { isPlatformBrowser } from '@angular/common';
import { Component, computed, DestroyRef, effect, inject, PLATFORM_ID, signal } from '@angular/core';
import { form, FormField, min, required } from '@angular/forms/signals';
import { TranslateDirective } from '@wawjs/ngx-translate';
import { BusinessCollection, type LiveDoc } from '../../../feature/firebase/business-collection';
import { SessionService } from '../../../feature/session/session.service';
import { CrmShellComponent } from '../../../layouts/crm-shell/crm-shell.component';
import type { LiveIngredient, RecipeLine } from '../../../feature/sales/sales.model';
import { inputNumber, money } from '../../../shared/format';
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
	recipe?: RecipeLine[];
}

interface ItemForm {
	name: string;
	description: string;
	price: number;
	categoryId: string;
}

/**
 * Live menu (M-01, M-04, M-05): categories and items in Firestore, stop list, and the recipe (tech
 * card) per item that the till uses to write ingredients off stock on every sale.
 */
@Component({
	imports: [CrmShellComponent, TranslateDirective, FormField],
	templateUrl: './menu-live.component.html',
	host: { ngSkipHydration: 'true' },
})
export class MenuLiveComponent {
	private readonly _session = inject(SessionService);

	protected readonly money = money;
	protected readonly inputNumber = inputNumber;
	protected readonly canEdit = canCurrent('editMenu');
	protected readonly canStop = canCurrent('stopList');
	protected readonly categories = new BusinessCollection<Category>('menuCategories', (a, b) => a.order - b.order);
	protected readonly items = new BusinessCollection<Item>('menuItems', (a, b) => a.name.localeCompare(b.name));
	protected readonly ingredients = new BusinessCollection<LiveIngredient>('ingredients', (a, b) => a.name.localeCompare(b.name));
	protected readonly recipe = signal<RecipeLine[]>([]);
	protected readonly recipeCost = computed(() =>
		this.recipe().reduce(
			(total, line) => total + line.amount * (this.ingredients.items().find((item) => item.id === line.ingredientId)?.cost ?? 0),
			0,
		),
	);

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
				if (this.canEdit) void this.ingredients.watch(businessId);
			}
		});
		inject(DestroyRef).onDestroy(() => {
			this.categories.stop();
			this.items.stop();
			this.ingredients.stop();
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
		this.recipe.set([]);
		this.sheetOpen.set(true);
	}

	protected openEdit(item: Item) {
		this.editingId.set(item.id);
		this.model.set({ name: item.name, description: item.description, price: item.price, categoryId: item.categoryId });
		this.recipe.set(item.recipe ?? []);
		this.sheetOpen.set(true);
	}

	protected async save() {
		if (this.itemForm().invalid()) return;

		const recipe = this.recipe().filter((line) => line.ingredientId && line.amount > 0);
		const value = { ...this.model(), price: Number(this.model().price), recipe };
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

	protected addRecipeLine() {
		this.recipe.update((lines) => [...lines, { ingredientId: this.ingredients.items()[0]?.id ?? '', amount: 0 }]);
	}

	protected setRecipeLine(index: number, patch: Partial<RecipeLine>) {
		this.recipe.update((lines) => lines.map((line, at) => (at === index ? { ...line, ...patch } : line)));
	}

	protected removeRecipeLine(index: number) {
		this.recipe.update((lines) => lines.filter((_line, at) => at !== index));
	}

	protected unitOf(ingredientId: string) {
		return this.ingredients.items().find((item) => item.id === ingredientId)?.unit ?? '';
	}

	protected selectValue(event: Event) {
		return (event.target as HTMLSelectElement).value;
	}

	protected toggle(item: Item) {
		void this.items.update(item.id, { available: !item.available });
	}
}
