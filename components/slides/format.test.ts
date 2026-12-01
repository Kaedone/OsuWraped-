import { describe, expect, it } from "vitest";
import {
  accuracyValue,
  capitalize,
  fitSize,
  monthShort,
  percentParts,
  percentValue,
  splitMods,
  splitTemplate,
} from "./format";

describe("форматирование слайдов", () => {
  it("проценты и точность", () => {
    expect(percentValue(0.06, "ru")).toBe("0,06");
    expect(percentValue(7.3, "en")).toBe("7.3");
    expect(percentValue(96.4, "ru")).toBe("96");
    expect(accuracyValue(0.9874, "ru")).toBe("98,74");
  });

  it("месяцы", () => {
    expect(monthShort(6, "en")).toBe("Jul");
    expect(monthShort(0, "ru")).toMatch(/^янв/);
  });

  it("моды", () => {
    expect(splitMods("HDDT")).toEqual(["HD", "DT"]);
    expect(splitMods("")).toEqual([]);
  });
});

describe("шаблоны и выделение", () => {
  it("делит шаблон по подстановке", () => {
    expect(splitTemplate("Ты сыграл {maps}.", "maps")).toEqual(["Ты сыграл", "."]);
    expect(splitTemplate("{medals} в 2026.", "medals")).toEqual(["", "в 2026."]);
    expect(
      splitTemplate("Ты в топ-{y}% всех игроков {mode}.", "y", (s) => s.replace("{mode}", "std")),
    ).toEqual(["Ты в топ-", "% всех игроков std."]);
    expect(capitalize("новых")).toBe("Новых");
  });

  it("выделяет проценты", () => {
    expect(percentParts("Ты в топ-13% игроков Reverse Arrow.")).toEqual([
      { text: "Ты в ", strong: false },
      { text: "топ-13%", strong: true },
      { text: " игроков Reverse Arrow.", strong: false },
    ]);
    expect(percentParts("More than 72% of players.").filter((p) => p.strong)).toEqual([
      { text: "72%", strong: true },
    ]);
  });
});

describe("fitSize", () => {
  it("keeps short text at max and shrinks long text", () => {
    expect(fitSize("14", 34)).toBe("34cqw");
    expect(fitSize("0,06%", 34)).toBe("22cqw");
    expect(fitSize("AVeryLongMapperNameHere", 12)).toBe("7cqw");
  });
});
