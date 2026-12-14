import { Component, computed, signal } from '@angular/core';
import { TranslateDirective } from '@wawjs/ngx-translate';
import {
	CATEGORIES,
	INGREDIENTS,
	MENU,
	MODIFIERS,
	itemCost,
	type MenuItem,
} from '../../../feature/demo/demo-data';
import { CrmShellComponent } from '../../../layouts/crm-shell/crm-shell.component';
import { money } from '../../../shared/format';
import { canCurrent } from '../../../shared/role';

/** Demo menu (M-01..M-05): categories, items, variants, modifiers, recipes with cost, stop list. */
@Component({
	imports: [CrmShellComponent, TranslateDirective],
	templateUrl: './menu.component.html',
	host: { ngSkipHydration: 'true' },
})
export class MenuComponent {
	protected readonly money = money;
	protected readonly categories = CATEGORIES;
	protected readonly modifierGroups = MODIFIERS;
	protected readonly canEdit = canCurrent('editMenu');
	protected readonly canStop = canCurrent('stopList');

	protected readonly items = signal<MenuItem[]>(MENU.map((item) => ({ ...item })));
	protected readonly category = signal('all');
	protected readonly openId = signal<string | null>(null);
	protected readonly visible = computed(() =>
		this.items().filter((item) => this.category() === 'all' || item.categoryId === this.category()),
	);
	protected readonly stopped = computed(() => this.items().filter((item) => !item.available).length);

	protected cost(item: MenuItem) {
		return itemCost(item);
	}

	protected margin(item: MenuItem) {
		return Math.round(((item.price - itemCost(item)) / item.price) * 100);
	}

	protected ingredient(id: string) {
		return INGREDIENTS.find((entry) => entry.id === id);
	}

	protected toggle(item: MenuItem) {
		this.items.update((list) =>
			list.map((entry) => (entry.id === item.id ? { ...entry, available: !entry.available } : entry)),
		);
	}
}
