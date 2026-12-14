import { tr } from '../../shared/i18n';
import type { Screen } from '../businesses/businesses.data';

/** One block of an article body: a paragraph, a subheading or a bullet list. */
export type ArticleBlock =
	| { type: 'p'; text: string }
	| { type: 'h2'; text: string }
	| { type: 'ul'; items: string[] };

export interface Article {
	slug: string;
	/** ISO date, shown in the reader's language. */
	date: string;
	minutes: number;
	title: string;
	excerpt: string;
	/** Route meta (English, like every route title). */
	metaTitle: string;
	metaDescription: string;
	cover: { screen: Screen; caption: string };
	body: ArticleBlock[];
}

/** Newest first. A new article only needs an entry here; its route is built from this list. */
export const ARTICLES: Article[] = [
	{
		slug: 'cappuccino-food-cost',
		date: '2026-12-15',
		minutes: 4,
		title: tr('How to calculate the food cost of a cappuccino'),
		excerpt: tr('Food cost shows how much of the price goes to ingredients. Here is how to count it for one cup, step by step.'),
		metaTitle: 'How to calculate the food cost of a cappuccino',
		metaDescription:
			'A step by step example of food cost for one cappuccino: recipe, ingredient prices, the cost of a cup and what the percentage tells you.',
		cover: { screen: 'stock', caption: tr('Stock levels with items running low') },
		body: [
			{
				type: 'p',
				text: tr('Food cost is the share of the price that you spend on ingredients. It is the first number to check when the till is busy but the profit is small.'),
			},
			{ type: 'h2', text: tr('1. Write down the recipe') },
			{
				type: 'p',
				text: tr('Take the amounts your baristas actually use, not the ones from a book. For our example: 18 g of coffee, 180 ml of milk and a cup with a lid for takeaway.'),
			},
			{ type: 'h2', text: tr('2. Price each ingredient') },
			{
				type: 'ul',
				items: [
					tr('Coffee at 800 ₴ per kilogram: 18 g cost 14.40 ₴'),
					tr('Milk at 42 ₴ per litre: 180 ml cost 7.56 ₴'),
					tr('A cup with a lid: 4 ₴'),
				],
			},
			{
				type: 'p',
				text: tr('Together that is about 26 ₴ for one cappuccino. With a price of 65 ₴, the food cost is 40%.'),
			},
			{ type: 'h2', text: tr('3. Check it every month') },
			{
				type: 'p',
				text: tr('Prices for beans and milk change, and so does your food cost. Count it again after every new invoice from a supplier, and compare it with the stocktaking: if more milk is gone than the recipes explain, look for waste.'),
			},
			{
				type: 'p',
				text: tr('In Waiter Cloud every sale writes off its recipe from the stock, so the food cost of each drink is counted for you.'),
			},
		],
	},
	{
		slug: 'qr-menu-checklist',
		date: '2026-12-15',
		minutes: 3,
		title: tr('What to put in the QR menu of a coffee shop'),
		excerpt: tr('A QR menu is the first thing many guests see. A short checklist to make it clear, current and easy to order from.'),
		metaTitle: 'What to put in the QR menu of a coffee shop',
		metaDescription:
			'A practical checklist for a coffee shop QR menu: categories, descriptions, photos, the stop list, table numbers and languages.',
		cover: { screen: 'guest-menu', caption: tr('The guest menu opened from a QR code') },
		body: [
			{
				type: 'p',
				text: tr('Guests scan the code while they wait in line or sit at a table. They need to find a drink in a few seconds and trust that it is available.'),
			},
			{ type: 'h2', text: tr('The checklist') },
			{
				type: 'ul',
				items: [
					tr('Few, clear categories: coffee, tea, cold drinks, bakery'),
					tr('A short description for drinks that not everyone knows'),
					tr('Current prices, the same as at the counter'),
					tr('Hide or mark items that have run out'),
					tr('One code per table, so orders come with the table number'),
					tr('A second language if you have tourists or students'),
				],
			},
			{ type: 'h2', text: tr('Keep one menu for everything') },
			{
				type: 'p',
				text: tr('Most mistakes happen when the QR menu, the till and the website are edited separately. Keep one menu: a price changed at the counter should change everywhere at once.'),
			},
			{
				type: 'p',
				text: tr('In Waiter Cloud the QR menu, the till and your menu website share one menu, and the stop list hides finished items for guests right away.'),
			},
		],
	},
	{
		slug: 'closing-the-shift',
		date: '2026-12-15',
		minutes: 3,
		title: tr('Closing the shift: an end of day checklist'),
		excerpt: tr('Ten minutes at closing save hours at the end of the month. What to check before you lock the door.'),
		metaTitle: 'Closing the shift: an end of day checklist',
		metaDescription:
			'What to check when a coffee shop closes the shift: cash in the till, card totals, refunds, the Z-report, write-offs and stock for tomorrow.',
		cover: { screen: 'shift', caption: tr('The shift with cash, card and refunds') },
		body: [
			{
				type: 'p',
				text: tr('A shift that is closed carefully is easy to check later. A shift that is closed in a hurry turns into questions from the accountant a month later.'),
			},
			{ type: 'h2', text: tr('Before you lock the door') },
			{
				type: 'ul',
				items: [
					tr('Count the cash and compare it with the expected amount'),
					tr('Check the card total against the terminal'),
					tr('Look through the refunds and discounts of the day'),
					tr('Close the shift with a Z-report'),
					tr('Write off what cannot be sold tomorrow'),
					tr('Check what is running low and order it'),
				],
			},
			{ type: 'h2', text: tr('When the cash does not match') },
			{
				type: 'p',
				text: tr('Do not fix the difference silently. Write it down with a short comment: most gaps turn out to be a missed cash out, a wrong refund or change given from a personal wallet.'),
			},
			{
				type: 'p',
				text: tr('In Waiter Cloud the shift page shows cash, card, refunds and cash in and out side by side, so the cashier sees the expected amount before closing.'),
			},
		],
	},
];

export const ARTICLE_BY_SLUG: Record<string, Article> = Object.fromEntries(
	ARTICLES.map((article) => [article.slug, article]),
);
