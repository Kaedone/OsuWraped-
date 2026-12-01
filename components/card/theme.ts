/**
 * Карточки в стиле «Пульс 2», палитра «Закат мягкий». Цвета из той же палитры, что слайды
 * (components/slides/palette.ts, сверены с --ra-* в app/globals.css): Satori не понимает
 * CSS-переменных, поэтому здесь hex.
 */
import { RA_HEX, slideHex } from "@/components/slides/palette";

const summary = slideHex("summary");

export const CARD_THEME = {
  background: RA_HEX.wine,
  panel: RA_HEX.card,
  ink: summary.ink,
  acc: summary.acc,
  acc2: summary.acc2,
  orange: RA_HEX.orange,
  display: "Dela Gothic One",
  text: "Onest",
} as const;

export const CARD_SIZES = {
  /** Сторис: Instagram, VK, Telegram. */
  story: { width: 1080, height: 1920 },
  /** Превью ссылки (Open Graph). */
  og: { width: 1200, height: 630 },
} as const;

export type CardFormat = keyof typeof CARD_SIZES;

export function isCardFormat(v: unknown): v is CardFormat {
  return v === "story" || v === "og";
}
