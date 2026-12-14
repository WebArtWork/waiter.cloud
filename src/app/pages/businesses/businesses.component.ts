import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslateDirective } from '@wawjs/ngx-translate';
import { BUSINESS_TYPES } from './businesses.data';

/** Public list of business types; each card opens its page with scenarios and screenshots. */
@Component({
	imports: [RouterLink, TranslateDirective],
	templateUrl: './businesses.component.html',
})
export class BusinessesComponent {
	protected readonly types = BUSINESS_TYPES;
}
