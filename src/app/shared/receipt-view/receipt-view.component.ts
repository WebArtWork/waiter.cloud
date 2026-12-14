import { Component, computed, input } from '@angular/core';
import { TranslateDirective } from '@wawjs/ngx-translate';
import { LEGAL, type Receipt } from '../../feature/demo/demo-data';
import { money } from '../format';
import { tr } from '../i18n';

const METHOD_LABEL = { cash: tr('Cash'), card: tr('Card'), online: tr('Online') };

/**
 * A receipt laid out like a fiscal one (P-04, L-01). Milestone 1 only reviews and prints receipts:
 * nothing is registered with the tax service, so every receipt says "Not fiscalized" (CRM.md →
 * Decisions, 2).
 */
@Component({
	selector: 'app-receipt-view',
	imports: [TranslateDirective],
	template: `
		<article
			class="mx-auto max-w-xs bg-white p-4 font-mono text-[12px] leading-5 text-black"
			aria-label="Receipt"
		>
			<p class="text-center font-bold">{{ business() }}</p>
			<p class="text-center">{{ legal.legalName }}</p>
			<p class="text-center">{{ legal.address }}</p>
			<p class="text-center"><span translate>Tax ID</span> {{ legal.taxId }}</p>
			<hr class="my-2 border-dashed border-black" />
			@for (line of receipt().lines; track $index) {
				<div class="flex justify-between gap-2">
					<span>{{ line.qty }} × {{ line.name }}</span>
					<span>{{ money(line.qty * line.price) }} A</span>
				</div>
			}
			@if (receipt().discount) {
				<div class="flex justify-between"><span translate>Discount</span><span>−{{ money(receipt().discount) }}</span></div>
			}
			<hr class="my-2 border-dashed border-black" />
			<div class="flex justify-between font-bold"><span translate>Total</span><span>{{ money(total()) }}</span></div>
			<div class="flex justify-between"><span [translate]="methodLabel()">{{ methodLabel() }}</span><span>{{ money(total()) }}</span></div>
			<div class="flex justify-between"><span translate>Tax A, no VAT</span><span>0,00</span></div>
			<hr class="my-2 border-dashed border-black" />
			<p><span translate>Receipt</span> № {{ receipt().number }} · {{ receipt().date }} {{ receipt().time }}</p>
			<p><span translate>Cashier</span>: {{ receipt().cashier }}</p>
			@if (receipt().refunded) {
				<p class="font-bold" translate>Refunded</p>
			}
			<p class="mt-2 text-center font-bold" translate>Not fiscalized: PRRO is not connected yet</p>
		</article>
	`,
})
export class ReceiptViewComponent {
	readonly receipt = input.required<Receipt>();
	readonly business = input('Bean There');

	protected readonly legal = LEGAL;
	protected readonly money = money;
	protected readonly total = computed(
		() => this.receipt().lines.reduce((sum, line) => sum + line.qty * line.price, 0) - this.receipt().discount,
	);
	protected readonly methodLabel = computed(() => METHOD_LABEL[this.receipt().method]);
}
