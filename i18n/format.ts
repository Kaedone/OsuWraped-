import type { Locale } from "./locales";

const NUMBER_LOCALE: Record<Locale, string> = { en: "en-US", ru: "ru-RU" };

/** 12480 → "12,480" (en) или "12 480" (ru, неразрывный пробел). */
export function formatNumber(value: number, locale: Locale, maximumFractionDigits = 0): string {
  return new Intl.NumberFormat(NUMBER_LOCALE[locale], { maximumFractionDigits }).format(value);
}

/** Дата скора: "Mar 14, 2026" / "14 мар. 2026 г.". */
export function formatDate(iso: string, locale: Locale): string {
  return new Intl.DateTimeFormat(NUMBER_LOCALE[locale], {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(iso));
}

/**
 * Подставляет значения в шаблон словаря: fill("Up {delta} spots", { delta: 12 }).
 * Числа форматируются по языку. Неизвестный ключ остаётся как есть, чтобы пропуск был виден.
 */
export function fill(
  template: string,
  values: Record<string, string | number>,
  locale: Locale = "en",
): string {
  return template.replace(/\{(\w+)\}/g, (match, key: string) => {
    const value = values[key];
    if (value === undefined) return match;
    return typeof value === "number" ? formatNumber(value, locale) : value;
  });
}

/**
 * Русское множественное число: plural(5, ["карта", "карты", "карт"]) → "карт".
 * Для английского берите формы { one, other } из словаря.
 */
export function plural(count: number, locale: Locale, forms: readonly string[]): string {
  const rule = new Intl.PluralRules(NUMBER_LOCALE[locale]).select(count);
  if (locale === "ru") {
    if (rule === "one") return forms[0];
    if (rule === "few") return forms[1];
    return forms[2] ?? forms[1];
  }
  return rule === "one" ? forms[0] : (forms[1] ?? forms[0]);
}

/** Число со словом: count(21, "ru", ["карту", "карты", "карт"]) → "21 карту". */
export function count(value: number, locale: Locale, forms: readonly string[]): string {
  return `${formatNumber(value, locale)} ${plural(value, locale, forms)}`;
}
