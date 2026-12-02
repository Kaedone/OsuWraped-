import type { WrappedData } from "@/types/wrapped";

/**
 * Урезанный снимок итога для публичной ссылки /s/<токен>: только то, что рисует итоговая карточка
 * (components/slides/summary-stats.ts и components/card/ShareCard.tsx). Помесячные игры,
 * история ранга, редкие медали, музыка, сравнения и прочее в публичную копию не попадают.
 * Форма остаётся WrappedData, чтобы карточка рисовалась тем же кодом, что и для самого игрока.
 */
export function cardSnapshot(d: WrappedData): WrappedData {
  return {
    schemaVersion: d.schemaVersion,
    calcVersion: d.calcVersion,
    generatedAt: d.generatedAt,
    year: d.year,
    ruleset: d.ruleset,
    slides: ["intro", "summary"],
    isShortVersion: d.isShortVersion,
    soundtrack: null,
    user: {
      id: 0,
      username: d.user.username,
      avatarUrl: d.user.avatarUrl,
      coverUrl: "",
      countryCode: "",
      teamName: null,
      joinYear: d.user.joinYear,
      yearsInGame: d.user.yearsInGame,
    },
    plays: d.plays && {
      total: d.plays.total,
      previousYearTotal: null,
      changePercent: null,
      byMonth: [],
      peakMonth: 0,
      currentMonthPartial: false,
      rulesetShare: d.plays.rulesetShare,
      comparison: null,
      reliability: d.plays.reliability,
    },
    hours: d.hours && { value: d.hours.value, comparison: null, reliability: d.hours.reliability },
    topPlays: d.topPlays && {
      best: d.topPlays.best,
      newInTop100: 0,
      newInTop200: 0,
      topCount: 0,
      favouriteMods: d.topPlays.favouriteMods.slice(0, 1),
      comparison: null,
      reliability: d.topPlays.reliability,
    },
    mostPlayed: d.mostPlayed && {
      map: d.mostPlayed.map,
      count: 0,
      reliability: d.mostPlayed.reliability,
    },
    favourites: d.favourites && {
      mapper: d.favourites.mapper && { ...d.favourites.mapper, userId: 0, count: 0 },
      artist: null,
      reliability: d.favourites.reliability,
    },
    rank: d.rank && {
      current: d.rank.current,
      countryRank: null,
      topPercent: d.rank.topPercent,
      history90: [],
      change90: null,
      peak: null,
      reliability: d.rank.reliability,
    },
    medals: d.medals && {
      countInYear: d.medals.countInYear,
      rarest: [],
      comparison: null,
      reliability: d.medals.reliability,
    },
    archetype: d.archetype && { id: d.archetype.id, traits: [], reliability: "estimate" },
    extras: {
      replaysWatchedInYear: 0,
      firstPlaces: 0,
      dailyStreakBest: 0,
      pp: 0,
      accuracy: 0,
      maximumCombo: 0,
    },
  };
}
