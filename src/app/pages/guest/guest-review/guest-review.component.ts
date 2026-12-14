import { Component, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslateDirective } from '@wawjs/ngx-translate';
import { DEMO_BUSINESS } from '../../../feature/session/session.service';
import { inputValue } from '../../../shared/format';

/**
 * Guest review (C-06): 4 or 5 stars invites the guest to post on Google Maps; 1 to 3 stars stays
 * private and goes to the manager in Telegram. Demo only for now: nothing is sent.
 */
@Component({
	imports: [RouterLink, TranslateDirective],
	templateUrl: './guest-review.component.html',
	host: { ngSkipHydration: 'true' },
})
export class GuestReviewComponent {
	protected readonly name = DEMO_BUSINESS.name;
	protected readonly inputValue = inputValue;
	protected readonly stars = [1, 2, 3, 4, 5];
	protected readonly rating = signal(0);
	protected readonly text = signal('');
	protected readonly sent = signal(false);
}
