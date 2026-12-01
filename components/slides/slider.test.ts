import { describe, expect, it } from "vitest";
import { rankSlider, smoothPath } from "./slider";

describe("слайдер", () => {
  it("гладкий путь начинается в первой точке и кончается в последней", () => {
    const d = smoothPath([
      [0, 0],
      [10, 5],
      [20, 0],
    ]);
    expect(d.startsWith("M0 0")).toBe(true);
    expect(d.endsWith("20 0")).toBe(true);
    expect(d.match(/C/g)).toHaveLength(2);
  });

  it("график ранга: рост ранга (число меньше) поднимает головку вверх", () => {
    const up = rankSlider(Array.from({ length: 90 }, (_, i) => 2600 - i * 8))!;
    expect(up.head).toEqual([84, 112]);
    const down = rankSlider(Array.from({ length: 90 }, (_, i) => 1000 + i * 8))!;
    expect(down.head[1]).toBe(160);
  });

  it("без ранга графика нет, ровный ранг посередине", () => {
    expect(rankSlider(Array(90).fill(0))).toBeNull();
    expect(rankSlider(Array(90).fill(500))!.head[1]).toBe(136);
  });
});
