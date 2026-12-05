/**
 * Что показать на итоговой карточке (слайд «Итог» и картинка для шеринга).
 * Только блоки, для которых есть данные: нули не рисуем.
 */

import { formatNumber, getDictionary, type Locale } from "@/i18n";
import type { WrappedData } from "@/types";
import { archetypeName } from "./archetype-name";
import { percentValue, splitMods } from "./format";
import { playerStrings } from "./strings";

export interface Stat {
  id:
    | "plays"
    | "hours"
    | "topPlay"
    | "rank"
    | "mods"
    | "medals"
    | "mapOfYear"
    | "mapperOfYear"
    | "archetype";
  label: string;
  value: string;
  /** Длинное значение (название карты, ник): мельче и до двух строк. */
  small?: boolean;
  /** Во всю ширину и акцентом (тип игрока). */
  wide?: boolean;
}

export function summaryStats(data: WrappedData, locale: Locale): Stat[] {
  const dict = getDictionary(locale);
  const s = playerStrings(locale).stats;
  const n = (v: number) => formatNumber(v, locale);
  const out: Stat[] = [];
  if (data.plays && data.plays.total > 0)
    out.push({ id: "plays", label: s.plays, value: n(data.plays.total) });
  if (data.hours && data.hours.value > 0)
    out.push({ id: "hours", label: s.hours, value: `~${n(data.hours.value)}` });
  if (data.topPlays)
    out.push({ id: "topPlay", label: s.topPlay, value: `${n(data.topPlays.best.pp)}pp` });
  if (data.rank?.topPercent != null)
    out.push({
      id: "rank",
      label: s.rank,
      value: `${locale === "ru" ? "топ" : "top"}-${percentValue(data.rank.topPercent, locale)}%`,
    });
  else if (data.rank?.current != null)
    out.push({ id: "rank", label: s.rank, value: `#${n(data.rank.current)}` });
  const mods = data.topPlays?.favouriteMods[0];
  if (mods)
    out.push({
      id: "mods",
      label: s.mods,
      value: splitMods(mods.combo).join("") || dict.slides.noMods,
    });
  if (data.medals && data.medals.countInYear > 0)
    out.push({ id: "medals", label: s.medals, value: n(data.medals.countInYear) });
  if (data.mostPlayed)
    out.push({
      id: "mapOfYear",
      label: s.mapOfYear,
      value: data.mostPlayed.map.title,
      small: true,
    });
  if (data.favourites?.mapper)
    out.push({
      id: "mapperOfYear",
      label: s.mapperOfYear,
      value: data.favourites.mapper.name,
      small: true,
    });
  if (data.archetype)
    out.push({
      id: "archetype",
      label: s.archetype,
      value: archetypeName(data.archetype.id, dict),
      wide: true,
    });
  return out;
}

/** Инициалы для круга-аватара, если картинки нет: «mintcircle» → «MI». */
export function initials(username: string): string {
  const parts = username.split(/[\s_\-.]+/).filter(Boolean);
  const s = parts.length > 1 ? parts[0][0] + parts[1][0] : username.slice(0, 2);
  return s.toUpperCase();
}

/**
 * Примерная ширина строки Dela Gothic One в em. Шрифт широкий, но цифра 1, точки,
 * запятые и строчные уже заглавных: без этого «top-1.1%» считался бы длиннее, чем есть.
 */
export function displayEms(text: string): number {
  let ems = 0;
  for (const ch of text) {
    if (/[.,:;'!|]/.test(ch)) ems += 0.3;
    else if (/[-~\s]/.test(ch)) ems += 0.5;
    else if (ch === "1") ems += 0.6;
    else if (/[0-9]/.test(ch)) ems += 0.8;
    else if (ch === "%" || ch === "#") ems += 0.9;
    else if (ch === ch.toLowerCase()) ems += 0.68;
    else ems += 0.85;
  }
  return ems;
}

/**
 * Размер шрифта, чтобы строка влезла в ширину: не крупнее base и не мельче min.
 * Единицы любые, но одни для всех трёх чисел (cqw слайда или u карточки).
 */
export function fitFont(text: string, base: number, width: number, min = base * 0.6): number {
  const size = width / Math.max(1, displayEms(text));
  return Math.round(Math.max(min, Math.min(base, size)) * 10) / 10;
}

/** Ширина ячейки в сетке итога и шапки с ником, в % ширины карточки. */
export const STAT_WIDTH = 34;
export const NAME_WIDTH = 60;

/**
 * Размер значения в ячейке итога (cqw слайда = u карточки). Число ужимаем, чтобы влезло
 * в строку. Название карты и ник маппера идут в две строки: ужимаем так, чтобы в строку
 * влезло самое длинное слово, тогда перенос будет между словами, а не посреди слова.
 */
export function statFont(st: Stat): number {
  if (!st.small) return fitFont(st.value, 6, STAT_WIDTH);
  const longest = st.value
    .split(/\s+/)
    .reduce((a, b) => (displayEms(b) > displayEms(a) ? b : a), "");
  return fitFont(longest, 4.4, STAT_WIDTH, 3.2);
}
