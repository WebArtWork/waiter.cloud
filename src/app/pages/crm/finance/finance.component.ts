import { Component, signal } from '@angular/core';
import { TranslateDirective } from '@wawjs/ngx-translate';
import { ACCOUNTS, EXPENSES, PNL } from '../../../feature/demo/demo-data';
import { CrmShellComponent } from '../../../layouts/crm-shell/crm-shell.component';
import { money, percent, sum } from '../../../shared/format';
import { tr } from '../../../shared/i18n';

type Tab = 'pnl' | 'expenses' | 'accounts';

/** Demo money (A-02..A-04 for Milestone 1): profit and loss, expenses, accounts and cash flow. */
@Component({
	imports: [CrmShellComponent, TranslateDirective],
	templateUrl: './finance.component.html',
	host: { ngSkipHydration: 'true' },
})
export class FinanceComponent {
	protected readonly money = money;
	protected readonly percent = percent;
	protected readonly tabs: { key: Tab; label: string }[] = [
		{ key: 'pnl', label: tr('Profit and loss') },
		{ key: 'expenses', label: tr('Expenses') },
		{ key: 'accounts', label: tr('Accounts') },
	];
	protected readonly tab = signal<Tab>('pnl');
	protected readonly pnl = PNL.map((month) => {
		const profit = month.revenue - month.foodCost - month.payroll - month.expenses;
		return { ...month, profit, margin: (profit / month.revenue) * 100 };
	});
	protected readonly expenses = EXPENSES;
	protected readonly expensesTotal = sum(EXPENSES, (expense) => expense.amount);
	protected readonly accounts = ACCOUNTS;
	protected readonly balance = sum(ACCOUNTS, (account) => account.balance);
}
