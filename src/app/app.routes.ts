import { Type } from '@angular/core';
import { Routes } from '@angular/router';
import { buildRouteMeta } from '@wawjs/ngx-default';
import { companyProfile } from './feature/company/company.data';
import { roleGuard } from './shared/role.guard';
import { isLiveSession, PAGE_BY_KEY } from './shared/role';
import { ARTICLES } from './pages/blog/blog.data';
import { BUSINESS_TYPES } from './pages/businesses/businesses.data';

const notFoundRoute = {
	data: {
		meta: {
			title: 'Page not found',
			robots: 'noindex, nofollow',
		},
	},
	loadComponent: () =>
		import('./pages/not-found/not-found.component').then((m) => m.NotFoundComponent),
};

type Loader = () => Promise<Type<unknown>>;

/** Meta for a public marketing page: its own title and description, the shared social image. */
const pageMeta = (path: string, title: string, description: string) => ({
	meta: { ...buildRouteMeta(companyProfile, path), title, description },
});

const appMeta = (title: string) => ({ meta: { title, robots: 'noindex, nofollow' } });

/**
 * A CRM page: the live component for a signed-in business member, the seeded demo otherwise
 * (CRM.md → Product shape). Prerender has no session, so it renders the demo.
 */
const crmPage = (path: string, demo: Loader, live?: Loader) => ({
	path,
	canActivate: [roleGuard],
	data: appMeta(PAGE_BY_KEY[path]?.label ?? 'Profile'),
	loadComponent: () => (live && isLiveSession() ? live() : demo()),
});

export const routes: Routes = [
	{
		path: '',
		data: {
			meta: {
				...buildRouteMeta(companyProfile, '/'),
				// The home title is the full company title (it already names the brand, and an org
				// title is the brand alone), so it gets no " | name" suffix and nothing is stripped.
				title: companyProfile.defaultSeo.title,
				titleSuffix: '',
			},
		},
		loadComponent: () =>
			import('./pages/landing/landing.component').then((m) => m.LandingComponent),
	},
	{
		path: 'pricing',
		data: pageMeta(
			'/pricing',
			'Pricing',
			'Waiter Cloud plans: a free QR menu and website, Start with the till, shifts and fiscal receipts, Pro with stock, money and reports.',
		),
		loadComponent: () =>
			import('./pages/pricing/pricing.component').then((m) => m.PricingComponent),
	},
	{
		path: 'businesses',
		data: pageMeta(
			'/businesses',
			'For your business',
			'How Waiter Cloud works for coffee shops, cafes, bakeries, restaurants and coffee kiosks, shown on real screens.',
		),
		loadComponent: () =>
			import('./pages/businesses/businesses.component').then((m) => m.BusinessesComponent),
	},
	// One static route per business type and article (no URL parameters), so each is prerendered.
	...BUSINESS_TYPES.map((type) => ({
		path: `businesses/${type.slug}`,
		data: {
			slug: type.slug,
			...pageMeta(`/businesses/${type.slug}`, type.metaTitle, type.metaDescription),
		},
		loadComponent: () =>
			import('./pages/businesses/business.component').then((m) => m.BusinessComponent),
	})),
	{
		path: 'blog',
		data: pageMeta(
			'/blog',
			'Blog',
			'Practical guides for coffee shop owners on food cost, the QR menu and the daily routine, from the Waiter Cloud team.',
		),
		loadComponent: () => import('./pages/blog/blog.component').then((m) => m.BlogComponent),
	},
	...ARTICLES.map((article) => ({
		path: `blog/${article.slug}`,
		data: {
			slug: article.slug,
			...pageMeta(`/blog/${article.slug}`, article.metaTitle, article.metaDescription),
		},
		loadComponent: () =>
			import('./pages/blog/article.component').then((m) => m.ArticleComponent),
	})),
	{
		path: 'login',
		data: appMeta('Sign in'),
		loadComponent: () => import('./pages/app/login/login.component').then((m) => m.LoginComponent),
	},
	{
		path: 'demo',
		data: appMeta('Demo'),
		loadComponent: () => import('./pages/app/demo/demo.component').then((m) => m.DemoComponent),
	},
	{
		path: 'onboarding',
		data: appMeta('Set up your business'),
		loadComponent: () =>
			import('./pages/app/onboarding/onboarding.component').then((m) => m.OnboardingComponent),
	},
	crmPage(
		'dashboard',
		() => import('./pages/crm/dashboard/dashboard.component').then((m) => m.DashboardComponent),
		() => import('./pages/crm/dashboard/dashboard-live.component').then((m) => m.DashboardLiveComponent),
	),
	crmPage(
		'pos',
		() => import('./pages/crm/pos/pos.component').then((m) => m.PosComponent),
		() => import('./pages/crm/pos/pos-live.component').then((m) => m.PosLiveComponent),
	),
	crmPage(
		'orders',
		() => import('./pages/crm/orders/orders.component').then((m) => m.OrdersComponent),
		() => import('./pages/crm/orders/orders-live.component').then((m) => m.OrdersLiveComponent),
	),
	crmPage(
		'shift',
		() => import('./pages/crm/shift/shift.component').then((m) => m.ShiftComponent),
		() => import('./pages/crm/shift/shift-live.component').then((m) => m.ShiftLiveComponent),
	),
	crmPage(
		'receipts',
		() => import('./pages/crm/receipts/receipts.component').then((m) => m.ReceiptsComponent),
		() => import('./pages/crm/receipts/receipts-live.component').then((m) => m.ReceiptsLiveComponent),
	),
	crmPage(
		'menu',
		() => import('./pages/crm/menu/menu.component').then((m) => m.MenuComponent),
		() => import('./pages/crm/menu/menu-live.component').then((m) => m.MenuLiveComponent),
	),
	crmPage(
		'stock',
		() => import('./pages/crm/stock/stock.component').then((m) => m.StockComponent),
		() => import('./pages/crm/stock/stock-live.component').then((m) => m.StockLiveComponent),
	),
	crmPage(
		'staff',
		() => import('./pages/crm/staff/staff.component').then((m) => m.StaffComponent),
		() => import('./pages/crm/staff/staff-live.component').then((m) => m.StaffLiveComponent),
	),
	crmPage(
		'finance',
		() => import('./pages/crm/finance/finance.component').then((m) => m.FinanceComponent),
		() => import('./pages/crm/finance/finance-live.component').then((m) => m.FinanceLiveComponent),
	),
	crmPage(
		'reports',
		() => import('./pages/crm/reports/reports.component').then((m) => m.ReportsComponent),
		() => import('./pages/crm/reports/reports-live.component').then((m) => m.ReportsLiveComponent),
	),
	crmPage(
		'guests',
		() => import('./pages/crm/guests/guests.component').then((m) => m.GuestsComponent),
		() => import('./pages/crm/guests/guests-live.component').then((m) => m.GuestsLiveComponent),
	),
	crmPage(
		'channels',
		() => import('./pages/crm/channels/channels.component').then((m) => m.ChannelsComponent),
		() => import('./pages/crm/channels/channels-live.component').then((m) => m.ChannelsLiveComponent),
	),
	crmPage(
		'settings',
		() => import('./pages/crm/settings/settings.component').then((m) => m.SettingsComponent),
		() =>
			import('./pages/crm/settings/settings-live.component').then((m) => m.SettingsLiveComponent),
	),
	crmPage('profile', () =>
		import('./pages/crm/profile/profile.component').then((m) => m.ProfileComponent),
	),
	{
		path: 'm',
		data: appMeta('Menu'),
		loadComponent: () =>
			import('./pages/guest/guest-menu/guest-menu.component').then((m) => m.GuestMenuComponent),
	},
	{
		path: 'm/review',
		data: appMeta('Leave a review'),
		loadComponent: () =>
			import('./pages/guest/guest-review/guest-review.component').then(
				(m) => m.GuestReviewComponent,
			),
	},
	// Prerendered to 404/index.html; the deploy workflow publishes it as 404.html for GitHub Pages.
	{ path: '404', ...notFoundRoute },
	// Unknown URLs reached inside the app (for example a broken link) show the same page.
	{ path: '**', ...notFoundRoute },
];
