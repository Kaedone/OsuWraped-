import { describe, expect, it } from "vitest";
import { FIXTURE_LABELS, loadFixture, type FixtureLabel } from "@/mocks/fixtures";
import { contractProblems } from "@/types/wrapped.test";
import { buildWrapped } from "./build";
import { neededUserIds } from "./blocks";
import type { WrappedInput } from "./input";
import { medalCatalog } from "./test-data";

/** Дата снятия фикстур: результат не зависит от дня запуска тестов. */
const NOW = new Date("2026-12-01T12:00:00Z");

function inputFor(label: FixtureLabel): WrappedInput {
  const f = loadFixture(label);
  return {
    year: 2026,
    ruleset: "osu",
    now: NOW,
    me: f.me,
    best: f.best,
    mostPlayed: f.mostPlayed,
    firstsCount: f.firsts.length,
    medalCatalog,
  };
}

describe("живые фикстуры: инварианты контракта", () => {
  for (const label of FIXTURE_LABELS) {
    it(label, () => {
      const input = inputFor(label);
      const d = buildWrapped(input);
      expect(contractProblems(d)).toEqual([]);
      expect(neededUserIds(input).length).toBeLessThanOrEqual(3);
      expect(d.topPlays?.best.mods ?? []).not.toContain("CL");
      for (const f of d.topPlays?.favouriteMods ?? []) expect(f.combo).not.toMatch(/CL|NC|PF/);
    });
  }
});

describe("живые фикстуры: смысл", () => {
  it("топ-100: «топ N%» не схлопывается в 0", () => {
    const d = buildWrapped(inputFor("top100"));
    expect(d.rank?.topPercent).toBeGreaterThan(0);
    expect(d.rank?.topPercent).toBeLessThan(0.01);
  });

  it("новичок: нет прошлого года", () => {
    const d = buildWrapped(inputFor("newbie"));
    expect(d.user.joinYear).toBe(2026);
    expect(d.plays?.previousYearTotal).toBeNull();
  });

  it("игрок mania: доля standard мала, часы считаются только за standard", () => {
    const d = buildWrapped(inputFor("mania"));
    expect(d.plays?.rulesetShare).toBeLessThan(0.9);
    const allModesHours =
      ((d.plays?.total ?? 0) * inputFor("mania").me.statistics.play_time) /
      inputFor("mania").me.statistics.play_count /
      3600;
    expect(d.hours?.value ?? 0).toBeLessThan(allModesHours);
  });
});
