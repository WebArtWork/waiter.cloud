import { Component, inject } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { TranslateDirective } from '@wawjs/ngx-translate';
import { ScreenshotComponent } from '../../shared/screenshot/screenshot.component';
import { articleDateFormatter } from './article-date';
import { ARTICLE_BY_SLUG, ARTICLES } from './blog.data';

/** One blog article; the slug comes from its route data (routes are built from ARTICLES). */
@Component({
	imports: [RouterLink, TranslateDirective, ScreenshotComponent],
	templateUrl: './article.component.html',
})
export class ArticleComponent {
	protected readonly article = ARTICLE_BY_SLUG[inject(ActivatedRoute).snapshot.data['slug'] as string];
	protected readonly more = ARTICLES.filter((article) => article !== this.article).slice(0, 2);
	protected readonly formatDate = articleDateFormatter();
}
