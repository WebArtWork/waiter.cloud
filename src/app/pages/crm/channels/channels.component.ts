import { Component, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslateDirective } from '@wawjs/ngx-translate';
import { CrmShellComponent } from '../../../layouts/crm-shell/crm-shell.component';
import { tr } from '../../../shared/i18n';

/**
 * Demo guest channels (G-01..G-06): the business site on a subdomain, QR codes per table, order
 * ahead for pickup, online payment with Monobank and order alerts in Telegram.
 */
@Component({
	imports: [CrmShellComponent, RouterLink, TranslateDirective],
	templateUrl: './channels.component.html',
	host: { ngSkipHydration: 'true' },
})
export class ChannelsComponent {
	protected readonly site = 'beanthere.waiter.cloud';
	protected readonly tables = [1, 2, 3, 4, 5, 6];
	protected readonly channels = signal([
		{ key: 'menu', icon: 'menu_book', label: tr('Online menu'), text: tr('Guests open the menu from a QR code or your link.'), on: true },
		{ key: 'table', icon: 'table_restaurant', label: tr('Order from the table'), text: tr('The guest scans the table QR, orders and pays or calls the barista.'), on: true },
		{ key: 'pickup', icon: 'shopping_bag', label: tr('Order ahead for pickup'), text: tr('The guest picks a time, pays online and skips the line.'), on: true },
		{ key: 'pay', icon: 'account_balance', label: tr('Online payment, Monobank'), text: tr('Card, Apple Pay and Google Pay through a Monobank acquiring account.'), on: false },
		{ key: 'telegram', icon: 'send', label: tr('Telegram alerts'), text: tr('New orders and low reviews go to your Telegram channel.'), on: true },
	]);

	protected toggle(key: string) {
		this.channels.update((list) => list.map((item) => (item.key === key ? { ...item, on: !item.on } : item)));
	}
}
