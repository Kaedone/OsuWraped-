import {
  PLAYLIST_MAX,
  SLIDE_IDS,
  WRAPPED_SCHEMA_VERSION,
  type SlideId,
  type Soundtrack,
  type WrappedData,
} from "@/types/wrapped";
import { archetypeTraits, pickArchetype } from "./archetypes";
import {
  extrasBlock,
  mapRef,
  favouritesBlock,
  hoursBlock,
  medalsBlock,
  mostPlayedBlock,
  playsBlock,
  rankBlock,
  scoresOfYear,
  topPlaysBlock,
  userBlock,
} from "./blocks";
import { CALC_VERSION, type WrappedInput } from "./input";

/** Игр за год меньше: короткая версия (интро, игры, итог) с предложением вернуться. */
export const SHORT_VERSION_PLAYS = 50;

/** Слайды, которые остаются в короткой версии. */
const SHORT_SLIDES: ReadonlySet<SlideId> = new Set(["intro", "plays", "capsule", "summary"]);

/**
 * Главная функция T4: сырые ответы API → WrappedData.
 * Сравнения «среди открывших сайт» здесь null: их добавляет `withComparisons` (T13).
 */
export function buildWrapped(input: WrappedInput): WrappedData {
  const plays = playsBlock(input);
  const total = plays?.total ?? 0;
  const isShortVersion = total < SHORT_VERSION_PLAYS;

  const topPlays = topPlaysBlock(input);
  const mostPlayed = mostPlayedBlock(input);
  const ofYear = scoresOfYear(input.best, input.year, input.ruleset);

  const full = {
    plays,
    hours: hoursBlock(input, total),
    topPlays,
    mostPlayed,
    favourites: favouritesBlock(input),
    rank: rankBlock(input),
    medals: medalsBlock(input),
    archetype: pickArchetype(input.ruleset, archetypeTraits(ofYear, plays?.byMonth ?? [])),
  };

  // Короткая версия: всё, кроме игр, прячем целиком (и слайд, и блок).
  const blocks: typeof full = isShortVersion
    ? {
        plays,
        hours: null,
        topPlays: null,
        mostPlayed: null,
        favourites: null,
        rank: null,
        medals: null,
        archetype: null,
      }
    : full;

  const has: Record<SlideId, boolean> = {
    intro: true,
    plays: blocks.plays != null,
    peakMonth: blocks.plays != null,
    hours: blocks.hours != null,
    topPlay: blocks.topPlays != null,
    newTopPlays: (blocks.topPlays?.newInTop200 ?? 0) > 0,
    mods: (blocks.topPlays?.favouriteMods.length ?? 0) > 0,
    mostPlayed: blocks.mostPlayed != null,
    favourites: blocks.favourites != null,
    rank: blocks.rank != null,
    medals: blocks.medals != null,
    archetype: blocks.archetype != null,
    capsule: true,
    summary: true,
  };
  const slides = SLIDE_IDS.filter((s) => has[s] && (!isShortVersion || SHORT_SLIDES.has(s)));

  const best = blocks.topPlays?.best.map;
  const fallback = blocks.mostPlayed?.map;
  const music = best ?? fallback;

  const playlist: Soundtrack[] = [];
  if (!isShortVersion) {
    const seen = new Set<number>();
    for (const s of ofYear) {
      if (playlist.length >= PLAYLIST_MAX) break;
      if (seen.has(s.beatmapset.id) || !s.beatmapset.preview_url) continue;
      seen.add(s.beatmapset.id);
      playlist.push(soundtrackOf(mapRef(s.beatmap, s.beatmapset)));
    }
    // Слайд «Любимое» говорит об артисте года: его карта должна быть в плейлисте,
    // даже если по pp она ниже первых 12 (плеер находит её по имени артиста).
    const favArtist = blocks.favourites?.artist?.name.toLowerCase();
    const own = new Set([best?.beatmapsetId, fallback?.beatmapsetId]);
    const byFav = ofYear.filter(
      (s) => s.beatmapset.artist.toLowerCase() === favArtist && s.beatmapset.preview_url,
    );
    const fav = byFav.find((s) => !own.has(s.beatmapset.id)) ?? byFav[0];
    if (fav && !seen.has(fav.beatmapset.id)) {
      if (playlist.length >= PLAYLIST_MAX) playlist.pop();
      playlist.push(soundtrackOf(mapRef(fav.beatmap, fav.beatmapset)));
    }
  }

  return {
    schemaVersion: WRAPPED_SCHEMA_VERSION,
    calcVersion: CALC_VERSION,
    generatedAt: input.now.toISOString(),
    year: input.year,
    ruleset: input.ruleset,
    slides,
    isShortVersion,
    soundtrack: music ? soundtrackOf(music) : null,
    playlist,
    user: userBlock(input),
    ...blocks,
    extras: extrasBlock(input),
  };
}

function soundtrackOf(m: {
  beatmapsetId: number;
  artist: string;
  title: string;
  previewUrl: string;
}): Soundtrack {
  return {
    beatmapsetId: m.beatmapsetId,
    artist: m.artist,
    title: m.title,
    previewUrl: m.previewUrl,
  };
}
