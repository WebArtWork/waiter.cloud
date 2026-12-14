import { NgOptimizedImage } from '@angular/common';
import { Component, computed, inject, input } from '@angular/core';
import { LanguageService, TranslateDirective, TranslateService } from '@wawjs/ngx-translate';

/**
 * A phone-sized screenshot of the demo CRM with a caption. The images are captured from the demo
 * coffee shop at 390x844 and live in `src/assets/images/screens/<language>/<screen>.webp`.
 */
@Component({
	selector: 'app-screenshot',
	imports: [NgOptimizedImage, TranslateDirective],
	template: `
		<figure class="mx-auto w-full max-w-[17rem]">
			<div
				class="overflow-hidden rounded-[calc(var(--radius-card)*2)] border border-[var(--c-border)] bg-[var(--c-bg-secondary)] p-2 shadow-[var(--shadow-md)]"
			>
				<img
					class="block h-auto w-full rounded-[calc(var(--radius-card)*1.4)]"
					[ngSrc]="src()"
					width="390"
					height="844"
					[alt]="alt()"
					[priority]="priority()"
				/>
			</div>
			<figcaption
				class="mt-3 text-center text-xs text-[var(--c-text-muted)]"
				[translate]="caption()"
			>
				{{ caption() }}
			</figcaption>
		</figure>
	`,
})
export class ScreenshotComponent {
	private readonly _languageService = inject(LanguageService);
	private readonly _translateService = inject(TranslateService);

	readonly screen = input.required<string>();
	readonly caption = input.required<string>();
	readonly priority = input(false);

	protected readonly alt = computed(() => {
		this._languageService.language();
		return this._translateService.translate(this.caption())();
	});
	protected readonly src = computed(
		() =>
			`/images/screens/${this._languageService.language() === 'ua' ? 'ua' : 'en'}/${this.screen()}.webp`,
	);
}
