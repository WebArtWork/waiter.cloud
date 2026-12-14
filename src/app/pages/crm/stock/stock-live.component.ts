import { isPlatformBrowser } from '@angular/common';
import { Component, computed, DestroyRef, effect, inject, PLATFORM_ID, signal } from '@angular/core';
import { form, FormField, min, required } from '@angular/forms/signals';
import { TranslateDirective } from '@wawjs/ngx-translate';
import { AuthService } from '../../../feature/auth/auth.service';
import { BusinessCollection, type LiveDoc } from '../../../feature/firebase/business-collection';
import { getDb } from '../../../feature/firebase/firebase-app';
import { dayOf, round2, timeOf, type LiveIngredient, type Unit } from '../../../feature/sales/sales.model';
import { SessionService } from '../../../feature/session/session.service';
import { CrmShellComponent } from '../../../layouts/crm-shell/crm-shell.component';
import { inputNumber, money, sum } from '../../../shared/format';
import { tr } from '../../../shared/i18n';
import { canCurrent } from '../../../shared/role';

type Tab = 'levels' | 'supply' | 'writeOff' | 'count' | 'order';

interface StockEvent extends LiveDoc {
	ingredientId: string;
	name: string;
	amount: number;
	unit: Unit;
	cost?: number;
	reason?: string;
	day: string;
	createdAt: number;
	byName: string;
}

interface Stocktake extends LiveDoc {
	day: string;
	createdAt: number;
	byName: string;
	lines: { ingredientId: string; name: string; expected: number; counted: number }[];
}

interface IngredientForm {
	name: string;
	unit: Unit;
	level: number;
	minimum: number;
	cost: number;
	supplier: string;
}

interface MoveForm {
	ingredientId: string;
	amount: number;
	cost: number;
	reason: string;
}

/**
 * Live stock (I-01..I-05): ingredient levels written off by recipes on every sale, deliveries that
 * add stock and an expense, manual write-offs with a reason, stock counts and supplier orders for
 * what runs low. Managers edit; cashiers count.
 */
@Component({
	imports: [CrmShellComponent, TranslateDirective, FormField],
	templateUrl: './stock-live.component.html',
	host: { ngSkipHydration: 'true' },
})
export class StockLiveComponent {
	private readonly _session = inject(SessionService);
	private readonly _auth = inject(AuthService);

	protected readonly money = money;
	protected readonly timeOf = timeOf;
	protected readonly inputNumber = inputNumber;
	protected readonly canEdit = canCurrent('editStock');
	protected readonly units: Unit[] = ['g', 'ml', 'pcs'];
	protected readonly tabs = computed<{ key: Tab; label: string }[]>(() => [
		{ key: 'levels', label: tr('Levels') },
		...(this.canEdit
			? [
					{ key: 'supply' as Tab, label: tr('Deliveries') },
					{ key: 'writeOff' as Tab, label: tr('Write-offs') },
				]
			: []),
		{ key: 'count', label: tr('Stock count') },
		...(this.canEdit ? [{ key: 'order' as Tab, label: tr('Supplier orders') }] : []),
	]);

	protected readonly ingredients = new BusinessCollection<LiveIngredient>('ingredients', (a, b) => a.name.localeCompare(b.name));
	protected readonly supplies = new BusinessCollection<StockEvent>('supplies', (a, b) => b.createdAt - a.createdAt);
	protected readonly writeOffs = new BusinessCollection<StockEvent>('writeOffs', (a, b) => b.createdAt - a.createdAt);
	protected readonly stocktakes = new BusinessCollection<Stocktake>('stocktakes', (a, b) => b.createdAt - a.createdAt);

	protected readonly tab = signal<Tab>('levels');
	protected readonly error = signal('');
	protected readonly saved = signal(false);
	protected readonly counts = signal<Record<string, number | null>>({});
	protected readonly value = computed(() => sum(this.ingredients.items(), (item) => Math.max(0, item.level) * item.cost));
	protected readonly low = computed(() => this.ingredients.items().filter((item) => item.level < item.minimum));
	protected readonly lastCount = computed(() => this.stocktakes.items()[0]?.day ?? '');
	protected readonly orders = computed(() => {
		const bySupplier = new Map<string, { name: string; amount: number; unit: string; cost: number }[]>();
		for (const item of this.low()) {
			const amount = Math.ceil((item.minimum * 2 - item.level) / 10) * 10;
			const supplier = item.supplier || tr('No supplier');
			bySupplier.set(supplier, [
				...(bySupplier.get(supplier) ?? []),
				{ name: item.name, amount, unit: item.unit, cost: amount * item.cost },
			]);
		}
		return [...bySupplier].map(([supplier, lines]) => ({ supplier, lines, total: sum(lines, (line) => line.cost) }));
	});

	protected readonly editingId = signal<string | null>(null);
	protected readonly sheetOpen = signal(false);
	protected readonly model = signal<IngredientForm>({ name: '', unit: 'g', level: 0, minimum: 0, cost: 0, supplier: '' });
	protected readonly ingredientForm = form(this.model, (path) => {
		required(path.name);
		min(path.minimum, 0);
		min(path.cost, 0);
	});

	protected readonly move = signal<MoveForm>({ ingredientId: '', amount: 0, cost: 0, reason: '' });
	protected readonly moveForm = form(this.move, (path) => {
		required(path.ingredientId);
		min(path.amount, 0.001);
		min(path.cost, 0);
	});
	protected readonly moveIngredient = computed(
		() => this.ingredients.items().find((item) => item.id === this.move().ingredientId) ?? null,
	);

	constructor() {
		const browser = isPlatformBrowser(inject(PLATFORM_ID));
		effect(() => {
			const businessId = this._session.businessId();
			if (!browser || !businessId) return;

			void this.ingredients.watch(businessId);
			void this.stocktakes.watch(businessId, (fs) => [fs.orderBy('createdAt', 'desc'), fs.limit(10)], 'recent');
			if (this.canEdit) {
				void this.supplies.watch(businessId, (fs) => [fs.orderBy('createdAt', 'desc'), fs.limit(30)], 'recent');
				void this.writeOffs.watch(businessId, (fs) => [fs.orderBy('createdAt', 'desc'), fs.limit(30)], 'recent');
			}
		});
		inject(DestroyRef).onDestroy(() =>
			[this.ingredients, this.supplies, this.writeOffs, this.stocktakes].forEach((list) => list.stop()),
		);
	}

	protected share(item: LiveIngredient) {
		return item.minimum ? Math.max(0, Math.min(100, Math.round((item.level / (item.minimum * 2)) * 100))) : 100;
	}

	protected openNew() {
		this.editingId.set(null);
		this.model.set({ name: '', unit: 'g', level: 0, minimum: 0, cost: 0, supplier: '' });
		this.sheetOpen.set(true);
	}

	protected openEdit(item: LiveIngredient) {
		if (!this.canEdit) return;
		this.editingId.set(item.id);
		this.model.set({ name: item.name, unit: item.unit, level: item.level, minimum: item.minimum, cost: item.cost, supplier: item.supplier });
		this.sheetOpen.set(true);
	}

	protected saveIngredient() {
		if (this.ingredientForm().invalid()) return;

		const value = this.model();
		const data = {
			name: value.name.trim(),
			unit: value.unit,
			minimum: Number(value.minimum),
			cost: Number(value.cost),
			supplier: value.supplier.trim(),
		};
		const id = this.editingId();
		void (id ? this.ingredients.update(id, data) : this.ingredients.add({ ...data, level: Number(value.level) }));
		this.sheetOpen.set(false);
	}

	protected removeIngredient() {
		const id = this.editingId();
		if (id) void this.ingredients.remove(id);
		this.sheetOpen.set(false);
	}

	/** A delivery adds stock, updates the unit cost and records the expense in Money. */
	protected async addSupply() {
		const item = this.moveIngredient();
		const { amount, cost } = this.move();
		if (!item || this.moveForm().invalid()) return;

		await this._batch((fs, batch, path) => {
			const now = Date.now();
			const day = dayOf(now);
			batch.set(path('supplies'), {
				ingredientId: item.id,
				name: item.name,
				amount: Number(amount),
				unit: item.unit,
				cost: Number(cost),
				day,
				createdAt: now,
				byName: this._name(),
			});
			batch.update(path('ingredients', item.id), {
				level: fs.increment(Number(amount)),
				...(cost ? { cost: Math.round((Number(cost) / Number(amount)) * 10000) / 10000 } : {}),
			});
			if (cost) {
				batch.set(path('expenses'), {
					day,
					category: 'Supplies',
					note: `${item.supplier ? item.supplier + ', ' : ''}${item.name} ${amount} ${item.unit}`,
					amount: Number(cost),
					createdAt: now,
				});
			}
		});
		this.move.set({ ingredientId: item.id, amount: 0, cost: 0, reason: '' });
	}

	protected async addWriteOff() {
		const item = this.moveIngredient();
		const { amount, reason } = this.move();
		if (!item || this.moveForm().invalid() || !reason.trim()) return;

		await this._batch((fs, batch, path) => {
			const now = Date.now();
			batch.set(path('writeOffs'), {
				ingredientId: item.id,
				name: item.name,
				amount: Number(amount),
				unit: item.unit,
				cost: round2(Number(amount) * item.cost),
				reason: reason.trim(),
				day: dayOf(now),
				createdAt: now,
				byName: this._name(),
			});
			batch.update(path('ingredients', item.id), { level: fs.increment(-Number(amount)) });
		});
		this.move.set({ ingredientId: item.id, amount: 0, cost: 0, reason: '' });
	}

	protected setCount(id: string, value: number | null) {
		this.counts.update((counts) => ({ ...counts, [id]: value }));
		this.saved.set(false);
	}

	protected variance(item: LiveIngredient) {
		const counted = this.counts()[item.id];
		return counted === null || counted === undefined ? null : round2(counted - item.level);
	}

	protected async saveCount() {
		const counts = this.counts();
		const counted = this.ingredients.items().filter((item) => counts[item.id] !== null && counts[item.id] !== undefined);
		if (!counted.length) return;

		await this._batch((_fs, batch, path) => {
			const now = Date.now();
			batch.set(path('stocktakes'), {
				day: dayOf(now),
				createdAt: now,
				byName: this._name(),
				lines: counted.map((item) => ({ ingredientId: item.id, name: item.name, expected: item.level, counted: counts[item.id]! })),
			});
			for (const item of counted) batch.update(path('ingredients', item.id), { level: counts[item.id]!, countedAt: now });
		});
		this.counts.set({});
		this.saved.set(true);
	}

	private _name() {
		const user = this._auth.member();
		return user?.displayName ?? user?.email ?? '';
	}

	/** One batch, not awaited past the local write, so stock works offline too. */
	private async _batch(
		build: (
			fs: typeof import('firebase/firestore'),
			batch: import('firebase/firestore').WriteBatch,
			path: (name: string, id?: string) => import('firebase/firestore').DocumentReference,
		) => void,
	) {
		const businessId = this._session.businessId();
		if (!businessId) return;

		this.error.set('');
		try {
			const [db, fs] = await Promise.all([getDb(), import('firebase/firestore')]);
			const batch = fs.writeBatch(db);
			build(fs, batch, (name, id) =>
				id ? fs.doc(db, 'businesses', businessId, name, id) : fs.doc(fs.collection(db, 'businesses', businessId, name)),
			);
			batch.commit().catch(() => this.error.set('Could not save changes. Please try again.'));
		} catch {
			this.error.set('Could not save changes. Please try again.');
		}
	}
}
