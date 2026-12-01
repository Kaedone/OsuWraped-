import { describe, expect, it } from "vitest";
import { accuracyValue, monthShort, percentValue, splitMods } from "./format";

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
