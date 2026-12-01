import type { Comparison } from "@/types";
import type { Dictionary } from "./dictionaries/en";
import { fill } from "./format";
import type { Locale } from "./locales";

/** Сравнения с меньшей выборкой не показываем (T13). */
export const MIN_COMPARISON_SAMPLE = 200;

/**
 * Строка сравнения по правилам из документа с текстами. Comparison считается только среди
 * игроков, открывших свой итог на сайте, поэтому текст всегда «игроков Reverse Arrow»,
 * а не «всех игроков» (точный топ по рангу — отдельная строка slides.rank.topAll).
 * < 50 скрываем; 50–74 «больше, чем у X%»; 75+ «ты в топ-Y%», Y = 100 − X, не меньше 1.
 */
export function comparisonLine(
  comparison: Comparison | null | undefined,
  dict: Dictionary,
  locale: Locale,
): string | null {
  if (!comparison || comparison.sampleSize < MIN_COMPARISON_SAMPLE) return null;
  const x = Math.round(comparison.percentile);
  if (!(x >= 50)) return null;
  if (x < 75) return fill(dict.comparison.moreThan, { x }, locale);
  return fill(dict.comparison.top, { y: Math.max(1, 100 - x) }, locale);
}
