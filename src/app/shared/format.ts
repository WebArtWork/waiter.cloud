const moneyFormat = new Intl.NumberFormat('uk-UA', { maximumFractionDigits: 2 });

/** Hryvnia amount as shown everywhere in the CRM: "1 250 ₴". */
export const money = (amount: number) => `${moneyFormat.format(Math.round(amount * 100) / 100)} ₴`;

export const percent = (value: number) => `${Math.round(value * 10) / 10}%`;

export const sum = <T>(items: T[], pick: (item: T) => number) =>
	items.reduce((total, item) => total + pick(item), 0);

export const slugify = (value: string) =>
	value
		.toLowerCase()
		.normalize('NFKD')
		.replace(/[^a-z0-9]+/g, '-')
		.replace(/^-+|-+$/g, '')
		.slice(0, 40);

/** Reads the value of an input event (keeps templates free of `$any`). */
export const inputValue = (event: Event) => (event.target as HTMLInputElement).value;

/** Reads a number from an input event; empty or invalid input gives null. */
export const inputNumber = (event: Event) => {
	const value = (event.target as HTMLInputElement).value.replace(',', '.');
	return value === '' || Number.isNaN(Number(value)) ? null : Number(value);
};
