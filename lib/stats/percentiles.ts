/**
 * T13: сравнения «больше, чем у X% игроков, открывших свой итог».
 * Только среди посетителей сайта: массовая выборка через API запрещена правилами.
 *
 * Поток: после расчёта сборка сохраняет `visitorMetrics(data)` в таблицу метрик (T5),
 * затем достаёт значения других посетителей за тот же год и режим и вызывает
 * `withComparisons(data, samples)`. Ранг сюда не входит: «топ N%» точно из API.
 */

import type { Comparison, WrappedData } from "@/types/wrapped";

/** Сравнение показываем, только когда посетителей набралось столько. */
export const MIN_SAMPLE_SIZE = 200;
/** Ниже этого перцентиля строку не показываем (формулировки только позитивные). */
export const MIN_VISIBLE_PERCENTILE = 50;

/** Метрики, по которым сравниваем (слайды 2, 4, 6, 11). */
export const COMPARISON_METRICS = ["plays", "hours", "newTopPlays", "medals"] as const;
export type ComparisonMetric = (typeof COMPARISON_METRICS)[number];

export type VisitorMetrics = Record<ComparisonMetric, number | null>;

/** Что сохранить о посетителе в таблицу метрик. null = блока нет, в выборку не идёт. */
export function visitorMetrics(d: WrappedData): VisitorMetrics {
  return {
    plays: d.plays?.total ?? null,
    hours: d.hours?.value ?? null,
    newTopPlays: d.topPlays?.newInTop200 ?? null,
    medals: d.medals?.countInYear ?? null,
  };
}

/** Число элементов отсортированного массива, строго меньших value (бинарный поиск). */
function countBelow(sorted: number[], value: number): number {
  let lo = 0;
  let hi = sorted.length;
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    if (sorted[mid] < value) lo = mid + 1;
    else hi = mid;
  }
  return lo;
}

/**
 * Доля выборки (0..100, вниз до целого) со значением строго меньше `value`.
 * `sample`: значения ДРУГИХ посетителей (самого игрока не включать).
 * Выборка меньше MIN_SAMPLE_SIZE: null.
 */
export function comparisonFor(
  value: number,
  sample: readonly number[],
  opts: { sorted?: boolean } = {},
): Comparison | null {
  const clean = sample.filter((v) => Number.isFinite(v));
  if (clean.length < MIN_SAMPLE_SIZE) return null;
  const sorted = opts.sorted ? clean : [...clean].sort((a, b) => a - b);
  const percentile = Math.floor((countBelow(sorted, value) / sorted.length) * 100);
  return { percentile, sampleSize: sorted.length };
}

/** Показывать ли строку сравнения на слайде. */
export function isComparisonVisible(c: Comparison | null | undefined): c is Comparison {
  return c != null && c.sampleSize >= MIN_SAMPLE_SIZE && c.percentile >= MIN_VISIBLE_PERCENTILE;
}

/**
 * Проставляет comparison в блоки. Сравнение ниже MIN_VISIBLE_PERCENTILE сохраняем
 * как null, чтобы ни один клиент случайно не показал «меньше, чем у…».
 */
export function withComparisons(
  d: WrappedData,
  samples: Partial<Record<ComparisonMetric, readonly number[]>>,
  opts: { sorted?: boolean } = {},
): WrappedData {
  const metrics = visitorMetrics(d);
  const cmp = (m: ComparisonMetric): Comparison | null => {
    const v = metrics[m];
    const s = samples[m];
    if (v == null || !s) return null;
    const c = comparisonFor(v, s, opts);
    return isComparisonVisible(c) ? c : null;
  };
  return {
    ...d,
    plays: d.plays && { ...d.plays, comparison: cmp("plays") },
    hours: d.hours && { ...d.hours, comparison: cmp("hours") },
    topPlays: d.topPlays && { ...d.topPlays, comparison: cmp("newTopPlays") },
    medals: d.medals && { ...d.medals, comparison: cmp("medals") },
  };
}
