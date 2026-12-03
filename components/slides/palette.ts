/**
 * Цвета слайдов «Пульс 2», палитра «Закат мягкий» (design/STYLE.md).
 * Сами цвета лежат один раз: CSS-переменные --ra-* в app/globals.css. Здесь только
 * какой токен на каком слайде. Hex-значения для картинок (Satori не знает CSS-переменных)
 * в RA_HEX; тест сверяет их с globals.css.
 */

import type { SlideId } from "@/types";

export const RA_TOKENS = [
  "wine",
  "card",
  "plum",
  "cream",
  "peach",
  "raspberry",
  "rose",
  "apricot",
  "orange",
] as const;
export type RaToken = (typeof RA_TOKENS)[number];

/** Те же значения, что --ra-* в app/globals.css (сверяет palette.test.ts). */
export const RA_HEX: Record<RaToken, string> = {
  wine: "#2b0d1a",
  card: "#3d1526",
  plum: "#4a1d5e",
  cream: "#f6e7d8",
  peach: "#ffd9c2",
  raspberry: "#c2324f",
  rose: "#e98aa0",
  apricot: "#ffb07a",
  orange: "#ff7a4d",
};

/** Четыре цвета слайда: фон, текст, акцент (тело слайдера), второй акцент; ar — стрелка. */
export interface SlideColors {
  bg: RaToken;
  ink: RaToken;
  acc: RaToken;
  acc2: RaToken;
  ar?: RaToken;
}

const wine: SlideColors = { bg: "wine", ink: "cream", acc: "rose", acc2: "orange" };
const cream: SlideColors = { bg: "cream", ink: "wine", acc: "raspberry", acc2: "rose" };
const plum: SlideColors = { bg: "plum", ink: "cream", acc: "apricot", acc2: "rose" };
const raspberry: SlideColors = { bg: "raspberry", ink: "cream", acc: "wine", acc2: "cream" };
const peach: SlideColors = { bg: "peach", ink: "wine", acc: "plum", acc2: "raspberry" };

/**
 * Пары из макета (блок [data-pal=soft]); слайды, которых нет в макете, по кругу
 * wine → cream → plum → raspberry → peach. Оранжевым фоном не заливаем.
 */
export const SLIDE_COLORS: Record<SlideId, SlideColors> = {
  intro: { bg: "wine", ink: "cream", acc: "orange", acc2: "rose" },
  plays: cream,
  peakMonth: wine,
  hours: plum,
  topPlay: wine,
  newTopPlays: cream,
  mods: plum,
  mostPlayed: raspberry,
  favourites: peach,
  rank: raspberry,
  medals: peach,
  archetype: { bg: "wine", ink: "cream", acc: "rose", acc2: "apricot" },
  capsule: cream,
  summary: { bg: "wine", ink: "cream", acc: "rose", acc2: "apricot" },
};

/** CSS-переменные слайда для style={…}. */
export function slideVars(id: SlideId): Record<string, string> {
  const c = SLIDE_COLORS[id];
  const v = (t: RaToken) => `var(--ra-${t})`;
  return {
    "--bg": v(c.bg),
    "--ink": v(c.ink),
    "--acc": v(c.acc),
    "--acc2": v(c.acc2),
    "--ar": v(c.ar ?? c.ink),
    // Приглушённые подписи (оси, месяцы, трек). На малиновом фоне крем даёт контраст только
    // 4,5:1, а полупрозрачный крем ~2,9:1 (WCAG 1.4.3): там подписи без прозрачности.
    "--soft": c.bg === "raspberry" ? "1" : "0.72",
  };
}

/** Те же цвета в hex: для картинок. */
export function slideHex(id: SlideId): Record<keyof SlideColors, string> {
  const c = SLIDE_COLORS[id];
  return {
    bg: RA_HEX[c.bg],
    ink: RA_HEX[c.ink],
    acc: RA_HEX[c.acc],
    acc2: RA_HEX[c.acc2],
    ar: RA_HEX[c.ar ?? c.ink],
  };
}
