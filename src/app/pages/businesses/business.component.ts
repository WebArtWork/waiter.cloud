import { Component, inject } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { TranslateDirective } from '@wawjs/ngx-translate';
import { ScreenshotComponent } from '../../shared/screenshot/screenshot.component';
import { BUSINESS_BY_SLUG, BUSINESS_TYPES } from './businesses.data';

/** One business type: its everyday scenarios, each with a screenshot of the demo. */
@Component({
	imports: [RouterLink, TranslateDirective, ScreenshotComponent],
	templateUrl: './business.component.html',
})
export class BusinessComponent {
	protected readonly type = BUSINESS_BY_SLUG[inject(ActivatedRoute).snapshot.data['slug'] as string];
	protected readonly others = BUSINESS_TYPES.filter((type) => type !== this.type);
}
