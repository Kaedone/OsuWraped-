/**
 * Инварианты контракта WrappedData. Расчёты (T4) гоняют их на своих результатах,
 * тесты контракта — на моках. Пустой массив = всё в порядке.
 */

import { PLAYLIST_MAX, SLIDE_IDS, type SlideId, type WrappedData } from "./wrapped";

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
  if (d.playlist) {
    if (d.playlist.length > PLAYLIST_MAX) p.push(`playlist: не больше ${PLAYLIST_MAX}`);
    const ids = d.playlist.map((t) => t.beatmapsetId);
    if (new Set(ids).size !== ids.length) p.push("playlist: повтор beatmapsetId");
  }
  return p;
}
