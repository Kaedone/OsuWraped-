/** Форматирование для слайдов поверх i18n (formatNumber, count, fill берём оттуда). */

import { formatNumber, type Locale } from "@/i18n";

const INTL: Record<Locale, string> = { en: "en-US", ru: "ru-RU" };

/** Процент без знака %: у маленьких чисел больше знаков («0,06», «7,3», «96»). */
export function percentValue(value: number, locale: Locale): string {
  const digits = value >= 10 ? 0 : value >= 1 ? 1 : 2;
  return formatNumber(value, locale, digits);
}

/** Точность 0..1 → «98,74» (без %: знак стоит в шаблоне словаря). */
export function accuracyValue(acc: number, locale: Locale): string {
  return new Intl.NumberFormat(INTL[locale], {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(acc * 100);
}

export function starsValue(stars: number, locale: Locale): string {
  return `${new Intl.NumberFormat(INTL[locale], { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(stars)}★`;
}

/** Короткое название месяца для графика: «июл», «Jul». */
export function monthShort(m: number, locale: Locale): string {
  return new Intl.DateTimeFormat(INTL[locale], { month: "short", timeZone: "UTC" })
    .format(Date.UTC(2026, m, 15))
    .replace(".", "");
}

/** Комбинация модов из контракта («HDDT», "") → ["HD", "DT"]; пустой массив = без модов. */
export function splitMods(combo: string): string[] {
  if (!combo) return [];
  return combo.match(/[A-Z0-9]{2}/g) ?? [combo];
}
