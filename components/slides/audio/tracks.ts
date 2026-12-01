import type { MapRef, SlideId, Soundtrack, WrappedData } from "@/types";

const fromMap = (m: MapRef): Soundtrack => ({
  beatmapsetId: m.beatmapsetId,
  artist: m.artist,
  title: m.title,
  previewUrl: m.previewUrl,
});

/**
 * Какая музыка играет на слайде. Слайды про конкретную карту играют её превью,
 * остальные — общий саундтрек итога. null: тишина.
 */
export function trackForSlide(slide: SlideId, data: WrappedData): Soundtrack | null {
  if (slide === "topPlay" && data.topPlays) return fromMap(data.topPlays.best.map);
  if (slide === "mostPlayed" && data.mostPlayed) return fromMap(data.mostPlayed.map);
  return data.soundtrack;
}

/** Длина плавного перехода между кругами цикла и между треками, секунды. */
export const CROSSFADE_S = 1.2;

/**
 * Пора ли начинать переход на новый круг. Превью ~10 с; если длина неизвестна
 * или трек короче двух переходов, цикл делает сам элемент (loop), без перехода.
 */
export function shouldStartLoopFade(currentTime: number, duration: number): boolean {
  if (!Number.isFinite(duration) || duration < CROSSFADE_S * 2) return false;
  return currentTime >= duration - CROSSFADE_S;
}

/** Громкость при плавном переходе: 0..1 за CROSSFADE_S, равная мощность. */
export function fadeGain(elapsedS: number, direction: "in" | "out"): number {
  const t = Math.min(Math.max(elapsedS / CROSSFADE_S, 0), 1);
  return direction === "in" ? Math.sin((t * Math.PI) / 2) : Math.cos((t * Math.PI) / 2);
}
