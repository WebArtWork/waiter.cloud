/**
 * Marks a source string in TypeScript for translation. It returns the text unchanged; templates pass
 * it to `[translate]`, and `tools/i18n/extract.mjs` collects every `tr()` string into `src/i18n/en.json`.
 */
export const tr = <T extends string>(text: T): T => text;
