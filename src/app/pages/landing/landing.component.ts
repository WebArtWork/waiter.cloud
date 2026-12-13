import { NgOptimizedImage } from '@angular/common';
import { Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslateDirective, TranslateService } from '@wawjs/ngx-translate';
import { companyProfile } from '../../feature/company/company.data';

interface IconCard {
	icon: string;
	title: string;
	text: string;
}

interface FeatureGroup {
	icon: string;
	title: string;
	items: string[];
}

interface DayStep {
	time: string;
	text: string;
}

interface TeamMember {
	name: string;
	role: string;
	photo: string;
}

interface ContactLink {
	icon: string;
	label: string;
	href: string;
}

@Component({
	imports: [NgOptimizedImage, RouterLink, TranslateDirective],
	templateUrl: './landing.component.html',
	styleUrl: './landing.component.scss',
})
export class LandingComponent {
	private readonly _translateService = inject(TranslateService);

	protected readonly company = companyProfile;
	protected readonly companyDescription = this._translateService.translate(
		companyProfile.description,
	);
	protected readonly earlyAccessHref = `mailto:${companyProfile.email}?subject=Waiter%20Cloud%20early%20access`;

	protected readonly heroStats = [
		{ label: 'Revenue', value: '₴18 420' },
		{ label: 'Receipts', value: '214' },
		{ label: 'Average check', value: '₴86' },
	];
	protected readonly heroTopSellers = [
		{ name: 'Cappuccino', count: 68, share: 100 },
		{ name: 'Flat white', count: 41, share: 60 },
		{ name: 'Croissant', count: 29, share: 43 },
	];

	protected readonly problems: IconCard[] = [
		{
			icon: 'apps',
			title: 'Too many separate tools',
			text: 'A cashier app, a QR menu, a delivery site, spreadsheets for stock and a notebook for shifts. None of them talk to each other.',
		},
		{
			icon: 'receipt_long',
			title: 'Paperwork and fiscal rules',
			text: 'Fiscal receipts, shift Z-reports and tax records take hours, and every mistake costs money.',
		},
		{
			icon: 'query_stats',
			title: 'No clear picture of profit',
			text: 'It is hard to see food cost, write-offs and which drinks actually make money.',
		},
		{
			icon: 'phone_iphone',
			title: 'Guests expect more',
			text: 'Order from the table, pay by phone, order ahead for pickup and collect rewards.',
		},
	];

	protected readonly featureGroups: FeatureGroup[] = [
		{
			icon: 'qr_code_2',
			title: 'For guests',
			items: [
				'QR menu that opens without an app',
				'Order and pay from the table',
				'Online ordering website on your own domain',
				'Pickup and delivery',
				'Table booking',
				'Reviews and a call-the-waiter button',
			],
		},
		{
			icon: 'point_of_sale',
			title: 'At the counter',
			items: [
				'Cashier (POS) on a tablet or phone',
				'Cash, card and online payments',
				'Fiscal receipts through a software cash register (PRRO)',
				'Order screen for baristas and the kitchen',
				'Tips for the team',
				'Keeps selling when the internet drops',
			],
		},
		{
			icon: 'inventory_2',
			title: 'Back office',
			items: [
				'Stock, recipes and food cost',
				'Suppliers and purchase orders',
				'Write-offs and stocktaking',
				'Staff, shifts and payroll',
				'Cash in the till and expenses',
			],
		},
		{
			icon: 'gavel',
			title: 'Reports and legal',
			items: [
				'Shift opening and closing with X and Z reports',
				'Sales, profit and product reports',
				'Income ledger for sole proprietors (FOP)',
				'Exports for your accountant',
				'All data safely stored in the cloud',
			],
		},
		{
			icon: 'loyalty',
			title: 'Growth',
			items: [
				'Loyalty program and cashback',
				'Promo codes and happy hours',
				'Customer base (CRM)',
				'Email and SMS campaigns',
				'Delivery platform orders in one place',
				'Marketing analytics and ad pixels',
			],
		},
	];

	protected readonly day: DayStep[] = [
		{
			time: 'Morning',
			text: 'Open the shift, check stock and the cash in the till.',
		},
		{
			time: 'Rush hour',
			text: 'Sell at the counter, take QR and pickup orders, issue fiscal receipts.',
		},
		{
			time: 'During the day',
			text: 'Ingredients are written off by recipe, and you get alerts when stock runs low.',
		},
		{
			time: 'Evening',
			text: 'Close the shift with a Z-report, count the cash and see the profit of the day.',
		},
		{
			time: 'End of the month',
			text: 'Payroll, the tax ledger and reports are ready for your accountant.',
		},
	];

	protected readonly steps: string[] = [
		'Register your coffee shop',
		'Get access to your dashboard',
		'Set up the menu, the till and QR codes',
		'Serve guests and watch the numbers',
	];

	protected readonly team: TeamMember[] = [
		{ name: 'Denys', role: 'CEO and developer', photo: '/images/team/d-honchar.jpg' },
		{ name: 'Natali', role: 'Agent', photo: '/images/team/natali.jpg' },
		{ name: 'Dmytro', role: 'CEO and UI/UX developer', photo: '/images/team/d-maksiuta.jpg' },
	];

	protected readonly contacts: ContactLink[] = [
		{ icon: 'mail', label: 'support@waiter.cloud', href: 'mailto:support@waiter.cloud' },
		{ icon: 'call', label: '+38 097 885 96 94', href: 'tel:+380978859694' },
		{ icon: 'send', label: 'Telegram', href: 'https://t.me/waitercloud' },
		{ icon: 'chat', label: 'Viber', href: 'viber://chat/?number=%2B380978859694' },
		{ icon: 'forum', label: 'WhatsApp', href: 'https://wa.me/380978859694' },
	];
}
