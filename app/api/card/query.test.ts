import { describe, expect, it } from "vitest";
import { CARD_DEFAULT_YEAR, mocksAllowed, parseCardQuery } from "./query";

const q = (s: string) => parseCardQuery(new URLSearchParams(s));

describe("разбор запроса карточки", () => {
  it("умолчания", () => {
    expect(q("")).toEqual({
      format: "story",
      locale: null,
      ruleset: "osu",
      year: CARD_DEFAULT_YEAR,
      mock: null,
    });
  });

  it("корректные значения", () => {
    expect(q("format=og&locale=en&ruleset=mania&year=2025&mock=mockNewbie")).toEqual({
      format: "og",
      locale: "en",
      ruleset: "mania",
      year: 2025,
      mock: "mockNewbie",
    });
  });

  it("мусор заменяется умолчаниями", () => {
    expect(q("format=gif&locale=de&ruleset=std&year=abc&mock=__proto__")).toEqual(q(""));
  });

  it("моки выключены только в продакшене Vercel", () => {
    expect(mocksAllowed({ VERCEL_ENV: "production" })).toBe(false);
    expect(mocksAllowed({ VERCEL_ENV: "preview" })).toBe(true);
    expect(mocksAllowed({})).toBe(true);
  });
});
