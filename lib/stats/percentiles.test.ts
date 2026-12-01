import { describe, expect, it } from "vitest";
import { mockTopPlayer } from "@/mocks/wrapped";
import {
  MIN_SAMPLE_SIZE,
  comparisonFor,
  isComparisonVisible,
  visitorMetrics,
  withComparisons,
} from "./percentiles";

const range = (n: number) => Array.from({ length: n }, (_, i) => i);

describe("процентили среди посетителей", () => {
  it("выборка меньше 200: сравнения нет", () => {
    expect(comparisonFor(10, range(MIN_SAMPLE_SIZE - 1))).toBeNull();
  });

  it("доля строго меньших, вниз до целого", () => {
    expect(comparisonFor(150, range(200))).toEqual({ percentile: 75, sampleSize: 200 });
    expect(comparisonFor(0, range(200))?.percentile).toBe(0);
    expect(comparisonFor(1e9, range(200))?.percentile).toBe(100);
  });

  it("равные значения не считаются «меньше»", () => {
    expect(comparisonFor(5, new Array(300).fill(5))?.percentile).toBe(0);
  });

  it("порядок выборки не важен; sorted=true пропускает сортировку", () => {
    const shuffled = range(400).reverse();
    expect(comparisonFor(100, shuffled)).toEqual(comparisonFor(100, range(400), { sorted: true }));
  });

  it("ниже 50-го перцентиля не показываем", () => {
    expect(isComparisonVisible({ percentile: 49, sampleSize: 500 })).toBe(false);
    expect(isComparisonVisible({ percentile: 50, sampleSize: 500 })).toBe(true);
    expect(isComparisonVisible(null)).toBe(false);
  });

  it("withComparisons ставит сравнения только выше медианы", () => {
    const d = withComparisons(mockTopPlayer, {
      plays: range(1000).map((i) => i * 10), // 14820 больше всех
      hours: range(1000).map((i) => i * 10), // 412 часов: ниже медианы
      newTopPlays: range(100), // мало посетителей
    });
    expect(d.plays?.comparison).toEqual({ percentile: 100, sampleSize: 1000 });
    expect(d.hours?.comparison).toBeNull();
    expect(d.topPlays?.comparison).toBeNull();
    expect(d.medals?.comparison).toBeNull();
  });

  it("метрики посетителя для таблицы", () => {
    expect(visitorMetrics(mockTopPlayer)).toEqual({
      plays: 14820,
      hours: 412,
      newTopPlays: 77,
      medals: mockTopPlayer.medals?.countInYear,
    });
  });
});
