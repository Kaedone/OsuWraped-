import type { ComponentType } from "react";
import type { SlideId } from "@/types";
import { ArchetypeSlide } from "./slides/archetype";
import { IntroSlide } from "./slides/intro";
import { FavouritesSlide, MostPlayedSlide } from "./slides/maps";
import { MedalsSlide } from "./slides/medals";
import { HoursSlide, PeakMonthSlide, PlaysSlide } from "./slides/plays";
import { RankSlide } from "./slides/rank";
import { SummarySlide } from "./slides/summary";
import { ModsSlide, NewTopPlaysSlide, TopPlaySlide } from "./slides/top-plays";
import type { SlideProps } from "./slides/types";

export interface SlideDef {
  Component: ComponentType<SlideProps>;
  /** Сколько слайд висит до автоперехода, мс. */
  durationMs: number;
}

/** Все 13 слайдов. Порядок показа задаёт `WrappedData.slides`, а не этот объект. */
export const SLIDES: Record<SlideId, SlideDef> = {
  intro: { Component: IntroSlide, durationMs: 6000 },
  plays: { Component: PlaysSlide, durationMs: 7000 },
  peakMonth: { Component: PeakMonthSlide, durationMs: 7000 },
  hours: { Component: HoursSlide, durationMs: 7000 },
  topPlay: { Component: TopPlaySlide, durationMs: 9000 },
  newTopPlays: { Component: NewTopPlaysSlide, durationMs: 7000 },
  mods: { Component: ModsSlide, durationMs: 7000 },
  mostPlayed: { Component: MostPlayedSlide, durationMs: 9000 },
  favourites: { Component: FavouritesSlide, durationMs: 7000 },
  rank: { Component: RankSlide, durationMs: 8000 },
  medals: { Component: MedalsSlide, durationMs: 7000 },
  archetype: { Component: ArchetypeSlide, durationMs: 8000 },
  summary: { Component: SummarySlide, durationMs: 10000 },
};
