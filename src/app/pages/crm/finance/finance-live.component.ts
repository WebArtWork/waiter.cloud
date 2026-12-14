import { isPlatformBrowser } from '@angular/common';
import { Component, computed, DestroyRef, effect, inject, PLATFORM_ID, signal } from '@angular/core';
import { form, FormField, min, required } from '@angular/forms/signals';
import { TranslateDirective } from '@wawjs/ngx-translate';
import { BusinessCollection, type LiveDoc } from '../../../feature/firebase/business-collection';
import { dayOf, round2, type LiveReceipt } from '../../../feature/sales/sales.model';
import { SessionService } from '../../../feature/session/session.service';
import { CrmShellComponent } from '../../../layouts/crm-shell/crm-shell.component';
import { money, percent, sum } from '../../../shared/format';
import { tr } from '../../../shared/i18n';
import { canCurrent } from '../../../shared/role';

type Tab = 'pnl' | 'expenses' | 'accounts';

interface Expense extends LiveDoc {
	day: string;
	category: string;
	note: string;
	amount: number;
	createdAt: number;
}

interface Account extends LiveDoc {
	name: string;
	kind: 'cash' | 'bank' | 'terminal';
	balance: number;
}

/** Expense categories; Supplies is stock bought (cash flow), food cost comes from sales instead. */
const CATEGORIES = [tr('Supplies'), tr('Rent'), tr('Utilities'), tr('Salaries'), tr('Taxes'), tr('Other')];

/**
 * Live money (R-03, R-04): expenses, money accounts and monthly profit and loss. Revenue and food
 * cost come from receipts (refunds excluded); payroll is the Salaries expenses; other expenses are
 * everything except Salaries and Supplies, because stock bought is counted as food cost when sold.
 */
@Component({
	imports: [CrmShellComponent, TranslateDirective, FormField],
	templateUrl: './finance-live.component.html',
	host: { ngSkipHydration: 'true' },
})
export class FinanceLiveComponent {
	private readonly _session = inject(SessionService);

	protected readonly money = money;
	protected readonly percent = percent;
	protected readonly canEdit = canCurrent('editStock');
	protected readonly categories = CATEGORIES;
	protected readonly kinds: { key: Account['kind']; label: string }[] = [
		{ key: 'cash', label: tr('Cash') },
		{ key: 'bank', label: tr('Bank account') },
		{ key: 'terminal', label: tr('Card terminal') },
	];
	protected readonly tabs: { key: Tab; label: string }[] = [
		{ key: 'pnl', label: tr('Profit and loss') },
		{ key: 'expenses', label: tr('Expenses') },
		{ key: 'accounts', label: tr('Accounts') },
	];
	protected readonly tab = signal<Tab>('pnl');

	/** First day of the month two months back: P&L shows three months. */
	private readonly _from = (() => {
		const date = new Date();
		return dayOf(new Date(date.getFullYear(), date.getMonth() - 2, 1));
	})();
	private readonly _month = dayOf().slice(0, 7);

	protected readonly receipts = new BusinessCollection<LiveReceipt>('receipts');
	protected readonly expenses = new BusinessCollection<Expense>('expenses', (a, b) => b.day.localeCompare(a.day) || b.createdAt - a.createdAt);
	protected readonly accounts = new BusinessCollection<Account>('accounts', (a, b) => a.name.localeCompare(b.name));

	protected readonly pnl = computed(() => {
		const months = [...new Set([this._from.slice(0, 7), this._month, ...this.receipts.items().map((r) => r.day.slice(0, 7))])]
			.filter((month) => month >= this._from.slice(0, 7))
			.sort();
		return months.map((month) => {
			const sold = this.receipts.items().filter((receipt) => !receipt.refunded && receipt.day.startsWith(month));
			const spent = this.expenses.items().filter((expense) => expense.day.startsWith(month));
			const revenue = sum(sold, (receipt) => receipt.total);
			const foodCost = sum(sold, (receipt) => receipt.cost);
			const payroll = sum(spent.filter((expense) => expense.category === 'Salaries'), (expense) => expense.amount);
			const other = sum(
				spent.filter((expense) => expense.category !== 'Salaries' && expense.category !== 'Supplies'),
				(expense) => expense.amount,
			);
			const profit = round2(revenue - foodCost - payroll - other);
			return { month, revenue, foodCost, payroll, expenses: other, profit, margin: revenue ? (profit / revenue) * 100 : 0 };
		});
	});
	protected readonly thisMonth = computed(() => this.pnl().find((row) => row.month === this._month) ?? null);
	protected readonly monthExpenses = computed(() =>
		sum(this.expenses.items().filter((expense) => expense.day.startsWith(this._month)), (expense) => expense.amount),
	);
	protected readonly balance = computed(() => sum(this.accounts.items(), (account) => account.balance));

	protected readonly expenseModel = signal({ day: dayOf(), category: 'Rent', note: '', amount: 0 });
	protected readonly expenseForm = form(this.expenseModel, (path) => {
		required(path.day);
		required(path.category);
		min(path.amount, 0.01);
	});
	protected readonly accountModel = signal({ name: '', kind: 'cash' as Account['kind'], balance: 0 });
	protected readonly accountForm = form(this.accountModel, (path) => {
		required(path.name);
	});
	protected readonly editingAccount = signal<string | null>(null);

	constructor() {
		const browser = isPlatformBrowser(inject(PLATFORM_ID));
		effect(() => {
			const businessId = this._session.businessId();
			if (!browser || !businessId) return;

			const from = this._from;
			void this.receipts.watch(businessId, (fs) => [fs.where('day', '>=', from)], from);
			void this.expenses.watch(businessId, (fs) => [fs.where('day', '>=', from)], from);
			void this.accounts.watch(businessId);
		});
		inject(DestroyRef).onDestroy(() => [this.receipts, this.expenses, this.accounts].forEach((list) => list.stop()));
	}

	protected addExpense() {
		if (this.expenseForm().invalid()) return;

		const value = this.expenseModel();
		void this.expenses.add({ ...value, note: value.note.trim(), amount: Number(value.amount), createdAt: Date.now() });
		this.expenseModel.set({ day: value.day, category: value.category, note: '', amount: 0 });
	}

	protected removeExpense(expense: Expense) {
		void this.expenses.remove(expense.id);
	}

	protected editAccount(account: Account) {
		this.editingAccount.set(account.id);
		this.accountModel.set({ name: account.name, kind: account.kind, balance: account.balance });
	}

	protected saveAccount() {
		if (this.accountForm().invalid()) return;

		const value = this.accountModel();
		const data = { name: value.name.trim(), kind: value.kind, balance: Number(value.balance) };
		const id = this.editingAccount();
		void (id ? this.accounts.update(id, data) : this.accounts.add(data));
		this.editingAccount.set(null);
		this.accountModel.set({ name: '', kind: 'cash', balance: 0 });
	}

	protected removeAccount() {
		const id = this.editingAccount();
		if (id) void this.accounts.remove(id);
		this.editingAccount.set(null);
		this.accountModel.set({ name: '', kind: 'cash', balance: 0 });
	}
}
