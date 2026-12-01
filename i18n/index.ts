import { en, type Dictionary } from "./dictionaries/en";
import { ru } from "./dictionaries/ru";
import type { Locale } from "./locales";

export type { Dictionary } from "./dictionaries/en";
export * from "./locales";
export * from "./format";
export { comparisonLine, MIN_COMPARISON_SAMPLE } from "./comparison";

const DICTIONARIES: Record<Locale, Dictionary> = { en, ru };

export function getDictionary(locale: Locale): Dictionary {
  return DICTIONARIES[locale];
}
