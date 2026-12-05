import { describe, expect, it } from "vitest";
import { fitFont, NAME_WIDTH, statFont } from "./summary-stats";

describe("итог: размеры шрифта (отзыв тестеров 5 дек)", () => {
  it("ранг «top-1.1%» набран тем же размером, что и остальные числа", () => {
    const rank = statFont({ id: "rank", label: "Rank", value: "top-1.1%" });
    const plays = statFont({ id: "plays", label: "Maps", value: "3,693" });
    expect(rank).toBe(6);
    expect(plays).toBe(6);
  });

  it("очень длинное число ужимается, но не мельче 60%", () => {
    const size = statFont({ id: "rank", label: "Rank", value: "#12,345,678" });
    expect(size).toBeLessThan(6);
    expect(size).toBeGreaterThanOrEqual(3.6);
  });

  it("ник в 15 знаков ужимается, короткий остаётся крупным", () => {
    expect(fitFont("TopAimer", 5.4, NAME_WIDTH, 3.6)).toBe(5.4);
    const long = fitFont("WWWWWWWWWWWWWWW", 5.4, NAME_WIDTH, 3.6);
    expect(long).toBeLessThan(5.4);
    expect(long).toBeGreaterThanOrEqual(3.6);
  });

  it("название карты переносится по словам: размер под самое длинное слово", () => {
    const short = statFont({ id: "mapOfYear", label: "", value: "Loop Song", small: true });
    const long = statFont({
      id: "mapOfYear",
      label: "",
      value: "Extraordinarily Nights",
      small: true,
    });
    expect(short).toBe(4.4);
    expect(long).toBeLessThan(4.4);
  });
});
