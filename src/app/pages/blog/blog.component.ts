import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslateDirective } from '@wawjs/ngx-translate';
import { articleDateFormatter } from './article-date';
import { ARTICLES } from './blog.data';

/** Public blog: the list of articles, newest first. */
@Component({
	imports: [RouterLink, TranslateDirective],
	templateUrl: './blog.component.html',
})
export class BlogComponent {
	protected readonly articles = ARTICLES;
	protected readonly formatDate = articleDateFormatter();
}
