import { describe, expect, it } from "vitest";
import { mockNewbie, mockTopPlayer } from "@/mocks/wrapped";
import { CROSSFADE_S, fadeGain, shouldStartLoopFade, trackForSlide } from "./tracks";

describe("музыка слайдов", () => {
  it("топ-плей и любимая карта играют свои превью, остальное общий трек", () => {
    const d = mockTopPlayer;
    expect(trackForSlide("topPlay", d)?.previewUrl).toBe(d.topPlays!.best.map.previewUrl);
    expect(trackForSlide("mostPlayed", d)?.previewUrl).toBe(d.mostPlayed!.map.previewUrl);
    expect(trackForSlide("intro", d)).toBe(d.soundtrack);
  });

  it("без саундтрека тишина", () => {
    expect(trackForSlide("intro", mockNewbie)).toBeNull();
    expect(trackForSlide("topPlay", mockNewbie)).toBeNull();
  });
});

describe("цикл превью", () => {
  it("переход начинается за CROSSFADE_S до конца", () => {
    expect(shouldStartLoopFade(5, 10)).toBe(false);
    expect(shouldStartLoopFade(10 - CROSSFADE_S, 10)).toBe(true);
  });

  it("неизвестная или короткая длина: без перехода", () => {
    expect(shouldStartLoopFade(1, NaN)).toBe(false);
    expect(shouldStartLoopFade(1, Infinity)).toBe(false);
    expect(shouldStartLoopFade(1, 2)).toBe(false);
  });

  it("громкость: от 0 до 1 и обратно, в середине равная мощность", () => {
    expect(fadeGain(0, "in")).toBe(0);
    expect(fadeGain(CROSSFADE_S, "in")).toBe(1);
    expect(fadeGain(0, "out")).toBe(1);
    expect(fadeGain(99, "out")).toBeCloseTo(0);
    const mid = CROSSFADE_S / 2;
    expect(fadeGain(mid, "in") ** 2 + fadeGain(mid, "out") ** 2).toBeCloseTo(1);
  });
});
