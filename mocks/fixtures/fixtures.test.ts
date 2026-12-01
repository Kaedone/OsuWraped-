import { describe, expect, it } from "vitest";
import { FIXTURE_LABELS, loadFixture } from "./index";

describe("живые фикстуры osu! API", () => {
  it.each(FIXTURE_LABELS)("%s: на месте поля, на которые опираются расчёты", (label) => {
    const f = loadFixture(label);
    expect(f.me.username).toBe(`fixture_${label}`);
    expect(f.me.statistics.play_count).toBeGreaterThan(0);
    expect(Object.keys(f.me.statistics_rulesets)).toContain("osu");
    expect(Array.isArray(f.me.monthly_playcounts)).toBe(true);
    expect(f.best.length).toBeGreaterThan(0);
    expect(f.best.length).toBeLessThanOrEqual(200);
    for (const s of f.best) {
      expect(s.beatmap.mode).toBe("osu");
      expect(Array.isArray(s.mods)).toBe(true);
      expect(typeof s.ended_at).toBe("string");
      expect(s.beatmapset.preview_url).toMatch(/preview/);
    }
    expect(f.mostPlayed.length).toBeGreaterThan(0);
  });
});
