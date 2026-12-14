import { isPlatformBrowser } from '@angular/common';
import { inject, PLATFORM_ID } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { getDemoPlan } from './plan';
import {
	defaultPageFor,
	getSessionRole,
	isLiveSession,
	isPageAllowed,
	isPageAvailable,
	LIVE_PAGES,
	SHELL_PAGES,
} from './role';

/**
 * CRM pages: no session goes to the demo picker; a live session opens only LIVE_PAGES; the demo
 * checks role and plan (CRM.md → Product shape). Prerender always renders the demo.
 */
export const roleGuard: CanActivateFn = (route) => {
	if (!isPlatformBrowser(inject(PLATFORM_ID))) return true;

	const router = inject(Router);
	const role = getSessionRole();
	const page = route.routeConfig?.path ?? '';

	if (!role) return router.parseUrl('/demo');

	if (isLiveSession()) {
		if (!isPageAllowed(role, page)) return router.parseUrl('/' + defaultPageFor(role));
		if (LIVE_PAGES.includes(page) || SHELL_PAGES.includes(page)) return true;

		return router.createUrlTree(['/' + defaultPageFor(role)], { queryParams: { soon: page } });
	}

	const plan = getDemoPlan();

	if (isPageAvailable(role, plan, page)) return true;

	const home = defaultPageFor(role, plan) ?? 'demo';

	return isPageAllowed(role, page)
		? router.createUrlTree(['/' + home], { queryParams: { locked: page } })
		: router.parseUrl('/' + home);
};
