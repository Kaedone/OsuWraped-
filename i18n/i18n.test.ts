import { describe, expect, it } from "vitest";
import { en } from "./dictionaries/en";
import { ru } from "./dictionaries/ru";
import {
  comparisonLine,
  count,
  fill,
  formatNumber,
  getDictionary,
  localeFromAcceptLanguage,
  pickLocale,
  withLocale,
} from "./index";

/** Все пути к строкам словаря: "home.login", "months.0"… */
function paths(value: unknown, prefix = ""): string[] {
  if (typeof value === "string") return [prefix];
  if (Array.isArray(value) && value.every((v) => typeof v === "string")) return [prefix];
  return Object.entries(value as object).flatMap(([k, v]) =>
    paths(v, prefix ? `${prefix}.${k}` : k),
  );
}

function get(obj: unknown, path: string): unknown {
  return path.split(".").reduce<unknown>((o, k) => (o as Record<string, unknown>)[k], obj);
}

const placeholders = (s: string) => [...s.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort();

describe("словари", () => {
  it("в ru и en одинаковые ключи и одинаковые подстановки", () => {
    expect(paths(ru)).toEqual(paths(en));
    for (const p of paths(en)) {
      const a = get(en, p);
      const b = get(ru, p);
      if (typeof a === "string") expect(placeholders(b as string), p).toEqual(placeholders(a));
    }
  });

  it("нигде нет слова Wrapped (товарный знак Spotify)", () => {
    expect(JSON.stringify(en)).not.toMatch(/wrapped/i);
    expect(JSON.stringify(ru)).not.toMatch(/wrapped/i);
  });

  it("в ru три формы множественного числа, в en две, месяцев 12", () => {
    for (const forms of Object.values(ru.units)) expect(forms).toHaveLength(3);
    for (const forms of Object.values(en.units)) expect(forms).toHaveLength(2);
    expect(ru.months).toHaveLength(12);
    expect(en.months).toHaveLength(12);
  });
});

describe("выбор языка", () => {
  it("cookie важнее браузера", () => {
    expect(pickLocale({ cookie: "en", acceptLanguage: "ru-RU,ru;q=0.9" })).toBe("en");
  });

  it("берёт первый поддерживаемый язык браузера с учётом q", () => {
    expect(localeFromAcceptLanguage("ru-RU,ru;q=0.9,en;q=0.8")).toBe("ru");
    expect(localeFromAcceptLanguage("de-DE,de;q=0.9,ru;q=0.7,en;q=0.5")).toBe("ru");
    expect(localeFromAcceptLanguage("en;q=0.5,ru;q=0.8")).toBe("ru");
    expect(localeFromAcceptLanguage("ru;q=0,en")).toBe("en");
  });

  it("по умолчанию английский", () => {
    expect(pickLocale({})).toBe("en");
    expect(pickLocale({ cookie: "fr", acceptLanguage: "de" })).toBe("en");
  });
});

describe("форматирование", () => {
  it("разделители тысяч: запятая в en, пробел в ru", () => {
    expect(formatNumber(12480, "en")).toBe("12,480");
    expect(formatNumber(12480, "ru").replace(/\s/g, " ")).toBe("12 480");
  });

  it("подставляет значения и оставляет неизвестные", () => {
    expect(fill("{name}, {x}% {y}", { name: "peppy", x: 12480 }, "en")).toBe("peppy, 12,480% {y}");
  });

  it("русское множественное число", () => {
    const maps = ru.units.maps;
    expect(count(1, "ru", maps)).toBe("1 карту");
    expect(count(3, "ru", maps)).toBe("3 карты");
    expect(count(11, "ru", maps)).toBe("11 карт");
    expect(count(21, "ru", maps)).toBe("21 карту");
    expect(count(1, "en", en.units.maps)).toBe("1 map");
    expect(count(2, "en", en.units.maps)).toBe("2 maps");
  });
});

describe("строка сравнения", () => {
  const cmp = (percentile: number, sampleSize = 500) => ({ percentile, sampleSize });
  const line = (p: number, locale: "ru" | "en" = "ru", sample?: number) =>
    comparisonLine(cmp(p, sample), getDictionary(locale), locale);

  it("ниже 50% и при маленькой выборке не показываем", () => {
    expect(line(49)).toBeNull();
    expect(line(80, "ru", 199)).toBeNull();
    expect(comparisonLine(null, ru, "ru")).toBeNull();
  });

  it("ступени 50–74 и 75+, всегда среди игроков сайта", () => {
    expect(line(50)).toBe("Больше, чем у 50% игроков Reverse Arrow.");
    expect(line(74)).toBe("Больше, чем у 74% игроков Reverse Arrow.");
    expect(line(87)).toBe("Ты в топ-13% игроков Reverse Arrow.");
    expect(line(97, "en")).toBe("You're in the top 3% of Reverse Arrow players.");
    expect(line(99.9)).toBe("Ты в топ-1% игроков Reverse Arrow.");
  });
});

describe("язык в адресе", () => {
  it("?lang главнее cookie и браузера", () => {
    expect(pickLocale({ query: "ru", cookie: "en", acceptLanguage: "en" })).toBe("ru");
    expect(pickLocale({ query: "fr", cookie: "ru" })).toBe("ru");
  });

  it("withLocale добавляет или заменяет lang, сохраняя остальное", () => {
    expect(withLocale("/", "ru")).toBe("/?lang=ru");
    expect(withLocale("/?auth=expired", "en")).toBe("/?auth=expired&lang=en");
    expect(withLocale("/year?lang=en&ruleset=osu#end", "ru")).toBe("/year?lang=ru&ruleset=osu#end");
    expect(withLocale("/terms", null)).toBe("/terms");
  });
});
