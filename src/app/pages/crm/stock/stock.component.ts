import { Component, computed, signal } from '@angular/core';
import { TranslateDirective } from '@wawjs/ngx-translate';
import { INGREDIENTS, type Ingredient } from '../../../feature/demo/demo-data';
import { CrmShellComponent } from '../../../layouts/crm-shell/crm-shell.component';
import { inputNumber, money, sum } from '../../../shared/format';
import { tr } from '../../../shared/i18n';
import { canCurrent } from '../../../shared/role';

type Tab = 'levels' | 'count' | 'order';

/** Demo stock (I-01..I-05): levels written off by recipes, low stock, counts and supplier orders. */
@Component({
	imports: [CrmShellComponent, TranslateDirective],
	templateUrl: './stock.component.html',
	host: { ngSkipHydration: 'true' },
})
export class StockComponent {
	protected readonly money = money;
	protected readonly inputNumber = inputNumber;
	protected readonly canEdit = canCurrent('editStock');
	protected readonly tabs: { key: Tab; label: string }[] = [
		{ key: 'levels', label: tr('Levels') },
		{ key: 'count', label: tr('Stock count') },
		{ key: 'order', label: tr('Supplier orders') },
	];

	protected readonly tab = signal<Tab>('levels');
	protected readonly items = signal<Ingredient[]>(INGREDIENTS.map((item) => ({ ...item })));
	protected readonly counts = signal<Record<string, number | null>>({});
	protected readonly saved = signal(false);
	protected readonly value = computed(() => sum(this.items(), (item) => item.level * item.cost));
	protected readonly low = computed(() => this.items().filter((item) => item.level < item.minimum));
	protected readonly orders = computed(() => {
		const bySupplier = new Map<string, { name: string; amount: number; unit: string; cost: number }[]>();
		for (const item of this.low()) {
			const amount = Math.ceil((item.minimum * 2 - item.level) / 10) * 10;
			bySupplier.set(item.supplier, [
				...(bySupplier.get(item.supplier) ?? []),
				{ name: item.name, amount, unit: item.unit, cost: amount * item.cost },
			]);
		}
		return [...bySupplier].map(([supplier, lines]) => ({ supplier, lines, total: sum(lines, (line) => line.cost) }));
	});

	protected share(item: Ingredient) {
		return Math.min(100, Math.round((item.level / (item.minimum * 2)) * 100));
	}

	protected setCount(id: string, value: number | null) {
		this.counts.update((counts) => ({ ...counts, [id]: value }));
		this.saved.set(false);
	}

	protected variance(item: Ingredient) {
		const counted = this.counts()[item.id];
		return counted === null || counted === undefined ? null : counted - item.level;
	}

	protected saveCount() {
		const counts = this.counts();
		this.items.update((list) =>
			list.map((item) => (counts[item.id] !== null && counts[item.id] !== undefined ? { ...item, level: counts[item.id]! } : item)),
		);
		this.counts.set({});
		this.saved.set(true);
	}
}
