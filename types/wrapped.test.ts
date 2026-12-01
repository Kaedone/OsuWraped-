import { describe, expect, it } from "vitest";
import { allMocks } from "@/mocks/wrapped";
import { SLIDE_IDS, type SlideId, type WrappedData } from "@/types";
import medals from "@/data/medals.json";

/** Какой блок данных нужен слайду (intro/summary берут только user). */
const SLIDE_BLOCK: Partial<Record<SlideId, keyof WrappedData>> = {
  plays: "plays",
  peakMonth: "plays",
  hours: "hours",
  topPlay: "topPlays",
  newTopPlays: "topPlays",
  mods: "topPlays",
  mostPlayed: "mostPlayed",
  favourites: "favourites",
  rank: "rank",
  medals: "medals",
  archetype: "archetype",
};

/** Инварианты контракта. Расчёты (T4) должны гонять их и на своих результатах. */
export function contractProblems(d: WrappedData): string[] {
  const p: string[] = [];
  if (d.slides[0] !== "intro" || d.slides.at(-1) !== "summary")
    p.push("slides должны начинаться с intro и кончаться summary");
  const order = d.slides.map((s) => SLIDE_IDS.indexOf(s));
  if (order.some((v, i) => v < 0 || (i > 0 && v <= order[i - 1])))
    p.push("slides: неизвестный id, повтор или неверный порядок");
  for (const s of d.slides) {
    const block = SLIDE_BLOCK[s];
    if (block && d[block] == null) p.push(`слайд ${s} показан, а ${block} = null`);
  }
  if (d.plays) {
    if (d.plays.byMonth.length !== 12) p.push("plays.byMonth: нужно ровно 12 значений");
    const sum = d.plays.byMonth.reduce((a, b) => a + b, 0);
    if (sum !== d.plays.total) p.push("plays.total не равен сумме byMonth");
    if (d.plays.byMonth[d.plays.peakMonth] !== Math.max(...d.plays.byMonth))
      p.push("plays.peakMonth не указывает на максимум");
  }
  if (d.rank && d.rank.history90.length !== 90) p.push("rank.history90: нужно ровно 90 значений");
  if (d.topPlays && d.topPlays.best.mods.includes("CL")) p.push("моды не должны содержать CL");
  if (d.medals && d.medals.rarest.length > 3) p.push("medals.rarest: не больше 3");
  return p;
}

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
