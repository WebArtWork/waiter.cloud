import { NgOptimizedImage } from '@angular/common';
import { Component, computed, inject } from '@angular/core';
import { LanguageService, TranslateDirective, TranslateService } from '@wawjs/ngx-translate';
import { ThemeService } from '@wawjs/ngx-ui';
import type { AppLanguage } from '../../../environments/environment.prod';

/** Language and theme pickers, shown on the sign in and profile pages. */
@Component({
	selector: 'app-preferences',
	imports: [NgOptimizedImage, TranslateDirective],
	template: `
		<p class="w-label" translate>Language</p>
		<div class="w-tabs">
			@for (item of languages(); track item.code) {
				<button
					type="button"
					class="w-chip"
					[attr.aria-pressed]="language() === item.code"
					(click)="setLanguage(item.code)"
				>
					<img
						class="h-4 w-6 rounded-[3px] border border-black/10 object-cover"
						alt=""
						[ngSrc]="item.flagSrc"
						width="24"
						height="16"
					/>
					{{ item.nativeName }}
				</button>
			}
		</div>
		<p class="w-label mt-3" translate>Theme</p>
		<div class="w-tabs">
			<button
				type="button"
				class="w-chip"
				[attr.aria-pressed]="mode() !== 'dark'"
				(click)="setMode('light')"
			>
				<span class="material-symbols-outlined text-[18px]" aria-hidden="true">light_mode</span>
				<span translate>Light</span>
			</button>
			<button
				type="button"
				class="w-chip"
				[attr.aria-pressed]="mode() === 'dark'"
				(click)="setMode('dark')"
			>
				<span class="material-symbols-outlined text-[18px]" aria-hidden="true">dark_mode</span>
				<span translate>Dark</span>
			</button>
		</div>
	`,
})
export class PreferencesComponent {
	private readonly _translate = inject(TranslateService);
	private readonly _language = inject(LanguageService);
	private readonly _theme = inject(ThemeService);

	protected readonly language = this._language.language;
	protected readonly mode = this._theme.mode;
	/** The default language first, then the rest by number of speakers. */
	protected readonly languages = computed(() => {
		const first = this._language.defaultLanguage();

		return (this._language.languages() as AppLanguage[])
			.slice()
			.sort(
				(a, b) =>
					Number(b.code === first) - Number(a.code === first) ||
					(b.population ?? 0) - (a.population ?? 0),
			);
	});

	protected setLanguage(code: string) {
		void this._translate.setLanguage(code);
	}

	protected setMode(mode: 'light' | 'dark') {
		this._theme.setMode(mode);
	}
}
