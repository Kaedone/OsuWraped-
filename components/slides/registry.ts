import type { ComponentType } from "react";
import type { SlideId } from "@/types";
import { ArchetypeSlide } from "./slides/archetype";
import { CapsuleSlide } from "./slides/capsule";
import { IntroSlide } from "./slides/intro";
import { FavouritesSlide, MostPlayedSlide } from "./slides/maps";
import { MedalsSlide } from "./slides/medals";
import { HoursSlide, PeakMonthSlide, PlaysSlide } from "./slides/plays";
import { RankSlide } from "./slides/rank";
import { SummarySlide } from "./slides/summary";
import { ModsSlide, NewTopPlaysSlide, TopPlaySlide } from "./slides/top-plays";
import type { SlideProps } from "./slides/types";

/** 11 секунд на слайд: по отзывам тестеров 7 секунд пролетали слишком быстро. */
const SLIDE_MS = 11000;

export interface SlideDef {
  Component: ComponentType<SlideProps>;
  /** Сколько слайд висит до автоперехода, мс. */
  durationMs: number;
  /** Слайд без таймера: листает сам игрок (поля ввода, анимация запечатывания). */
  manual?: boolean;
}

/** Все 14 слайдов. Порядок показа задаёт `WrappedData.slides`, а не этот объект. */
export const SLIDES: Record<SlideId, SlideDef> = {
  intro: { Component: IntroSlide, durationMs: SLIDE_MS },
  plays: { Component: PlaysSlide, durationMs: SLIDE_MS },
  peakMonth: { Component: PeakMonthSlide, durationMs: SLIDE_MS },
  hours: { Component: HoursSlide, durationMs: SLIDE_MS },
  topPlay: { Component: TopPlaySlide, durationMs: SLIDE_MS },
  newTopPlays: { Component: NewTopPlaysSlide, durationMs: SLIDE_MS },
  mods: { Component: ModsSlide, durationMs: SLIDE_MS },
  mostPlayed: { Component: MostPlayedSlide, durationMs: SLIDE_MS },
  favourites: { Component: FavouritesSlide, durationMs: SLIDE_MS },
  rank: { Component: RankSlide, durationMs: SLIDE_MS },
  medals: { Component: MedalsSlide, durationMs: SLIDE_MS },
  archetype: { Component: ArchetypeSlide, durationMs: SLIDE_MS },
  capsule: { Component: CapsuleSlide, durationMs: SLIDE_MS, manual: true },
  summary: { Component: SummarySlide, durationMs: SLIDE_MS },
};
