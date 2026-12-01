import { describe, expect, it } from "vitest";
import { allMocks } from "@/mocks/wrapped";
import { contractProblems } from "@/types";
import medals from "@/data/medals.json";

describe("контракт WrappedData на моках", () => {
  for (const [name, mock] of Object.entries(allMocks)) {
    it(name, () => expect(contractProblems(mock)).toEqual([]));
  }
});

describe("каталог медалей", () => {
  it("непустой, у каждой медали есть id, имя и доля 0..1", () => {
    expect(medals.medals.length).toBeGreaterThan(300);
    for (const m of medals.medals) {
      expect(m.id).toBeTypeOf("number");
      expect(m.name).toBeTruthy();
      expect(m.achieved_percent).toBeGreaterThanOrEqual(0);
      expect(m.achieved_percent).toBeLessThanOrEqual(1);
    }
  });
});
