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

/**
 * Делит шаблон словаря по подстановке `key`: «Ты сыграл {maps}.» → ["Ты сыграл", "."].
 * Остальные подстановки заполняются. Нужно, чтобы число стояло крупно, а слова вокруг мелко.
 */
export function splitTemplate(
  template: string,
  key: string,
  fillRest: (s: string) => string = (s) => s,
): [string, string] {
  const token = `{${key}}`;
  const i = template.indexOf(token);
  if (i < 0) return [fillRest(template).trim(), ""];
  return [fillRest(template.slice(0, i)).trim(), fillRest(template.slice(i + token.length)).trim()];
}

/** Первая буква заглавная: «новых медалей» → «Новых медалей». */
export function capitalize(s: string): string {
  return s ? s[0].toUpperCase() + s.slice(1) : s;
}

/** Делит фразу на куски: проценты («топ-13%», «72%») отдельно, чтобы выделить их цветом. */
export function percentParts(text: string): { text: string; strong: boolean }[] {
  return text
    .split(/((?:[^\s]*-)?\d[\d  ,.]*\s?%)/u)
    .filter(Boolean)
    .map((part) => ({ text: part, strong: /\d\s?%$/.test(part) }));
}

/**
 * Размер шрифта (в cqw) для крупной строки Dela Gothic One, чтобы она влезла в ширину слайда.
 * Средняя ширина знака шрифта около 0.78 em; не меньше min, дальше пусть переносится.
 */
export function fitSize(text: string, max: number, min = 7, width = 86): string {
  const size = width / (Math.max(1, [...text].length) * 0.78);
  return `${Math.max(min, Math.min(max, Math.floor(size * 10) / 10))}cqw`;
}
