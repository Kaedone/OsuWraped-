import { isCardFormat, type CardFormat } from "@/components/card/theme";
import { isLocale, type Locale } from "@/i18n";
import { allMocks } from "@/mocks/wrapped";
import { RULESETS, type Ruleset } from "@/types";

/** Год итогов по умолчанию. */
export const CARD_DEFAULT_YEAR = 2026;

export type MockName = keyof typeof allMocks;

export interface CardQuery {
  format: CardFormat;
  locale: Locale | null; // null: язык запроса (cookie, Accept-Language)
  ruleset: Ruleset;
  year: number;
  mock: MockName | null;
}

/** Разбор ?format=story|og&locale=&ruleset=&year=&mock=. Мусор заменяется умолчаниями. */
export function parseCardQuery(params: URLSearchParams): CardQuery {
  const format = params.get("format");
  const locale = params.get("locale");
  const ruleset = params.get("ruleset");
  const year = Number(params.get("year"));
  const mock = params.get("mock");
  return {
    format: isCardFormat(format) ? format : "story",
    locale: isLocale(locale) ? locale : null,
    ruleset: (RULESETS as readonly string[]).includes(ruleset ?? "") ? (ruleset as Ruleset) : "osu",
    year: Number.isInteger(year) && year >= 2007 && year <= 2100 ? year : CARD_DEFAULT_YEAR,
    mock: mock && Object.hasOwn(allMocks, mock) ? (mock as MockName) : null,
  };
}

/** Моки доступны везде, кроме продакшена на Vercel (как страница /dev/slides). */
export function mocksAllowed(env: Record<string, string | undefined> = process.env): boolean {
  return env.VERCEL_ENV !== "production";
}
