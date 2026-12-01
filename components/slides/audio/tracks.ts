import type { MapRef, SlideId, Soundtrack, WrappedData } from "@/types";

const fromMap = (m: MapRef): Soundtrack => ({
  beatmapsetId: m.beatmapsetId,
  artist: m.artist,
  title: m.title,
  previewUrl: m.previewUrl,
});

/**
 * Какая музыка играет на слайде. Слайды про конкретную карту играют её превью, остальные
 * по очереди берут разные превью из плейлиста года, чтобы 10-секундный кусок не крутился
 * по кругу. Нет плейлиста (старый кэш) или он пуст: общий саундтрек. null: тишина.
 */
/**
 * Фанфары на слайде ранга: собственный синтез (audio/fanfare/gen.py), лицензия наша,
 * файл лежит в public/audio. MP3, чтобы играл и Safari.
 */
export const FANFARE: Soundtrack = {
  beatmapsetId: 0,
  artist: "Reverse Arrow",
  title: "Fanfare",
  previewUrl: "/audio/fanfare.mp3",
};

export function trackForSlide(slide: SlideId, data: WrappedData): Soundtrack | null {
  const top = data.topPlays?.best.map;
  const most = data.mostPlayed?.map;
  if (slide === "topPlay" && top) return fromMap(top);
  if (slide === "mostPlayed" && most) return fromMap(most);
  if (slide === "rank") return FANFARE;

  // Карты своих слайдов в общую очередь не берём, чтобы не звучали дважды.
  const own = new Set(
    [data.slides.includes("topPlay") && top, data.slides.includes("mostPlayed") && most]
      .filter((m): m is MapRef => !!m)
      .map((m) => m.beatmapsetId),
  );

  // «Любимое»: играет карта артиста года, о котором говорит слайд (лучше не та,
  // что уже звучала на топ-плее или любимой карте).
  const favArtist = data.favourites?.artist?.name.toLowerCase();
  const byFav = (data.playlist ?? []).filter((t) => t.artist.toLowerCase() === favArtist);
  const favTrack = byFav.find((t) => !own.has(t.beatmapsetId)) ?? byFav[0];
  if (slide === "favourites" && favTrack) return favTrack;
  if (favTrack && data.slides.includes("favourites")) own.add(favTrack.beatmapsetId);

  const queue = (data.playlist ?? []).filter((t) => !own.has(t.beatmapsetId));
  if (queue.length === 0) return data.soundtrack;
  const rest: SlideId[] = data.slides.filter(
    (s) =>
      s !== "topPlay" && s !== "mostPlayed" && s !== "rank" && !(s === "favourites" && favTrack),
  );
  const i = Math.max(0, rest.indexOf(slide));
  return queue[i % queue.length];
}

/** Длина плавного перехода между кругами цикла и между треками, секунды. */
export const CROSSFADE_S = 1.5;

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
