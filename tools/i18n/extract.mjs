// Collects translation keys and appends the new ones to src/i18n/en.json (existing order kept).
// Sources: elements with a bare `translate` attribute in templates (their trimmed text), `tr('...')`
// in TypeScript, and error or message strings that templates show through `[translate]`.
// Then it lists the keys every other language file still lacks, so they can be translated in the
// same order. Run: node tools/i18n/extract.mjs
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const files = (dir) =>
	readdirSync(dir, { withFileTypes: true }).flatMap((entry) =>
		entry.isDirectory() ? files(join(dir, entry.name)) : [join(dir, entry.name)],
	);

const keys = [];
const add = (text) => {
	const key = text.replace(/\s+/g, ' ').trim();
	if (key && !keys.includes(key)) keys.push(key);
};

const element =
	/<([a-z0-9-]+)((?:[^>"]|"[^"]*")*?)\stranslate((?:\s(?:[^>"]|"[^"]*")*)?)>([\s\S]*?)<\/\1\s*>/g;
const scanTemplate = (html) => {
	for (const match of html.matchAll(element)) {
		if (!match[4].includes('<') && !match[4].includes('{{')) add(match[4]);
	}
};

const sources = files('src/app').sort();

for (const file of sources.filter((name) => name.endsWith('.html'))) {
	scanTemplate(readFileSync(file, 'utf8'));
}

for (const file of sources.filter((name) => name.endsWith('.ts'))) {
	const code = readFileSync(file, 'utf8');
	for (const match of code.matchAll(/template:\s*`([\s\S]*?)`/g)) scanTemplate(match[1]);
	for (const match of code.matchAll(/\btr\(\s*'((?:[^'\\]|\\.)*)'\s*\)/g)) add(match[1].replace(/\\'/g, "'"));
	for (const match of code.matchAll(/\.(?:error|message|loadError)\.set\(\s*'((?:[^'\\]|\\.)*)'\s*\)/g)) add(match[1]);
	for (const match of code.matchAll(/this\._fail\(\s*'((?:[^'\\]|\\.)*)'\s*\)/g)) add(match[1]);
}

const enPath = 'src/i18n/en.json';
const en = JSON.parse(readFileSync(enPath, 'utf8'));
const added = keys.filter((key) => !en.includes(key));

if (added.length) {
	writeFileSync(enPath, JSON.stringify([...en, ...added], null, '\t') + '\n');
}

console.log(`en.json: ${en.length + added.length} keys, ${added.length} added`);

for (const file of readdirSync('src/i18n').filter((name) => name.endsWith('.json') && name !== 'en.json')) {
	const other = JSON.parse(readFileSync(join('src/i18n', file), 'utf8'));
	const missing = en.length + added.length - other.length;
	console.log(`${file}: ${other.length} keys${missing > 0 ? `, ${missing} to translate (append in en.json order)` : ''}`);
}
