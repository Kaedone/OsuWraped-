import type { Comparison, Ruleset } from "@/types";
import type { Dictionary } from "./dictionaries/en";
import { fill } from "./format";
import type { Locale } from "./locales";

/** Сравнения с меньшей выборкой не показываем (T13). */
export const MIN_COMPARISON_SAMPLE = 200;

/**
 * Строка «больше, чем у X% игроков» по правилам из документа с текстами:
 * < 50 скрываем; 50–74 «больше, чем у X%»; 75–94 «ты в топ-Y%»; 95+ «ты в топ-Y% всех игроков».
 * Y = 100 − X, округляем до целого, не меньше 1.
 */
export function comparisonLine(
  comparison: Comparison | null | undefined,
  dict: Dictionary,
  locale: Locale,
  ruleset: Ruleset,
): string | null {
  if (!comparison || comparison.sampleSize < MIN_COMPARISON_SAMPLE) return null;
  const x = Math.round(comparison.percentile);
  if (!(x >= 50)) return null;
  const y = Math.max(1, 100 - x);
  const t = dict.comparison;
  if (x < 75) return fill(t.moreThan, { x }, locale);
  if (x < 95) return fill(t.top, { y }, locale);
  return fill(t.topAll, { y, mode: dict.rulesets[ruleset] }, locale);
}
