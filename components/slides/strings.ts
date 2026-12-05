/**
 * Тексты самого плеера (кнопки, подписи для экранного диктора, подписи статистики),
 * которых нет в словаре i18n. Тексты слайдов берём из словаря (`dict.slides`).
 * Если T8 захочет держать всё в одном словаре, этот блок переезжает туда как `player`.
 */

import type { Locale } from "@/i18n";
import type { SlideId } from "@/types";

const ru = {
  region: "Твой {year} в osu!",
  slideOf: "Слайд {i} из {n}: {label}",
  pause: "Пауза",
  resume: "Продолжить",
  paused: "Пауза",
  soundOn: "Включить звук",
  soundOff: "Выключить звук",
  soundError: "Не удалось загрузить музыку",
  prev: "Предыдущий слайд",
  next: "Следующий слайд",
  restart: "Смотреть сначала",
  playAgain: "Сыграть снова на osu!",
  openInOsu: "Открыть в osu!",
  playTopAgain: "Сыграть «{title}» ещё раз",
  decemberPartial: "Декабрь ещё идёт.",
  youAreHere: "ты здесь",
  you: "Ты",
  rankLine: "ранг за 90 дней",
  stats: {
    plays: "Карт сыграно",
    hours: "Часов",
    peakMonth: "Лучший месяц",
    topPlay: "Топ-плей",
    rank: "Ранг",
    mods: "Любимые моды",
    medals: "Медалей",
    mapOfYear: "Карта всех времён",
    mapperOfYear: "Маппер года",
    archetype: "Тип игрока",
    accuracy: "Точность",
  },
  labels: {
    intro: "Интро",
    plays: "Карты за год",
    peakMonth: "Самый активный месяц",
    hours: "Часы в игре",
    topPlay: "Лучший скор года",
    newTopPlays: "Новые топ-скоры",
    mods: "Любимые моды",
    mostPlayed: "Твоя карта",
    favourites: "Маппер и артист года",
    rank: "Ранг",
    medals: "Медали",
    archetype: "Тип игрока",
    capsule: "Капсула времени",
    summary: "Итог",
  } satisfies Record<SlideId, string>,
};

export type PlayerStrings = typeof ru;

const en: PlayerStrings = {
  region: "Your {year} in osu!",
  slideOf: "Slide {i} of {n}: {label}",
  pause: "Pause",
  resume: "Resume",
  paused: "Paused",
  soundOn: "Turn sound on",
  soundOff: "Turn sound off",
  soundError: "Couldn't load the music",
  prev: "Previous slide",
  next: "Next slide",
  restart: "Watch again",
  playAgain: "Play it again on osu!",
  openInOsu: "Open in osu!",
  playTopAgain: "Play “{title}” again",
  decemberPartial: "December isn't over yet.",
  youAreHere: "you're here",
  you: "You",
  rankLine: "rank over 90 days",
  stats: {
    plays: "Maps played",
    hours: "Hours",
    peakMonth: "Best month",
    topPlay: "Top play",
    rank: "Rank",
    mods: "Favourite mods",
    medals: "Medals",
    mapOfYear: "All-time top map",
    mapperOfYear: "Mapper of the year",
    archetype: "Player type",
    accuracy: "Accuracy",
  },
  labels: {
    intro: "Intro",
    plays: "Maps this year",
    peakMonth: "Most active month",
    hours: "Hours played",
    topPlay: "Best play of the year",
    newTopPlays: "New top plays",
    mods: "Favourite mods",
    mostPlayed: "Your map",
    favourites: "Mapper and artist of the year",
    rank: "Rank",
    medals: "Medals",
    archetype: "Player type",
    capsule: "Time capsule",
    summary: "Summary",
  },
};

const STRINGS: Record<Locale, PlayerStrings> = { ru, en };

export function playerStrings(locale: Locale): PlayerStrings {
  return STRINGS[locale];
}
