import { computed, inject, type Signal } from '@angular/core';
import { LanguageService } from '@wawjs/ngx-translate';

/** Formats ISO dates in the reader's language ("15 December 2026", "15 грудня 2026 р."). */
export function articleDateFormatter(): Signal<(date: string) => string> {
	const languageService = inject(LanguageService);

	return computed(() => {
		const format = new Intl.DateTimeFormat(languageService.language() === 'ua' ? 'uk-UA' : 'en-GB', {
			day: 'numeric',
			month: 'long',
			year: 'numeric',
			timeZone: 'UTC',
		});

		return (date: string) => format.format(new Date(date));
	});
}
