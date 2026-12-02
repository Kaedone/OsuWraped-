import { describe, expect, it } from "vitest";
import { getDictionary } from "@/i18n";
import { allMocks } from "@/mocks/wrapped";
import { accuracyGoal, capsuleIdeas, countGoal, ppGoal, rankGoal } from "./capsule-ideas";

describe("цели для капсулы времени", () => {
  it("ранг: ближайшая круглая отметка выше", () => {
    expect(rankGoal(12345)).toBe(10000);
    expect(rankGoal(4800)).toBe(4000);
    expect(rankGoal(10000)).toBe(9000);
    expect(rankGoal(4000)).toBe(3000);
    expect(rankGoal(950)).toBe(900);
    expect(rankGoal(10)).toBeNull();
  });
  it("карты: круглое число минимум на 10% выше", () => {
    expect(countGoal(4213)).toBe(5000);
    expect(countGoal(4900)).toBe(6000);
    expect(countGoal(9000)).toBe(10000);
    expect(countGoal(9500)).toBe(11000);
    expect(countGoal(5)).toBeNull();
  });
  it("pp и точность", () => {
    expect(ppGoal(412)).toBe(420);
    expect(ppGoal(417)).toBe(430);
    expect(accuracyGoal(0.973)).toBe(97.5);
    expect(accuracyGoal(0.9951)).toBeNull();
  });
  it("подсказки на обоих языках без пустых мест и повторов", () => {
    for (const data of Object.values(allMocks)) {
      for (const locale of ["ru", "en"] as const) {
        const ideas = capsuleIdeas(data, locale, getDictionary(locale));
        expect(ideas.length).toBeGreaterThanOrEqual(2);
        expect(new Set(ideas).size).toBe(ideas.length);
        for (const i of ideas) expect(i).not.toMatch(/[{}]|undefined|NaN/);
      }
    }
  });
});
