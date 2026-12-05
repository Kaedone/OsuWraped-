/**
 * Моки WrappedData для разработки слайдов (T6) и картинок (T7) без API.
 * Игроки вымышленные; карты и мапсеты с выдуманными id, обложки и превью
 * указывают на реальные хосты osu! по формату, но могут не открываться.
 */

import type { MapRef, WrappedData } from "@/types";

const map = (
  id: number,
  artist: string,
  title: string,
  version: string,
  stars: number,
): MapRef => ({
  beatmapId: id * 10,
  beatmapsetId: id,
  artist,
  title,
  version,
  mapperName: "ExampleMapper",
  mapperId: 1000 + id,
  starRating: stars,
  coverUrl: `https://assets.ppy.sh/beatmaps/${id}/covers/cover@2x.jpg`,
  previewUrl: `https://b.ppy.sh/preview/${id}.mp3`,
});

const base = {
  schemaVersion: 1,
  calcVersion: "mock-1",
  generatedAt: "2026-12-15T12:00:00Z",
  year: 2026,
  ruleset: "osu",
} as const;

/** Топ-игрок: все слайды, высокие проценты. */
export const mockTopPlayer: WrappedData = {
  ...base,
  slides: [
    "intro",
    "plays",
    "peakMonth",
    "hours",
    "topPlay",
    "newTopPlays",
    "mods",
    "mostPlayed",
    "favourites",
    "rank",
    "medals",
    "archetype",
    "capsule",
    "summary",
  ],
  isShortVersion: false,
  soundtrack: {
    beatmapsetId: 900001,
    artist: "Example Artist",
    title: "Hyperdrive",
    previewUrl: "https://b.ppy.sh/preview/900001.mp3",
  },
  playlist: [
    {
      beatmapsetId: 900001,
      artist: "Example Artist",
      title: "Hyperdrive",
      previewUrl: "https://b.ppy.sh/preview/900001.mp3",
    },
    {
      beatmapsetId: 900003,
      artist: "Example Band",
      title: "Glass Sky",
      previewUrl: "https://b.ppy.sh/preview/900003.mp3",
    },
    {
      beatmapsetId: 900004,
      artist: "Example Artist",
      title: "Night Drive",
      previewUrl: "https://b.ppy.sh/preview/900004.mp3",
    },
    {
      beatmapsetId: 900005,
      artist: "Another Band",
      title: "Paper Moon",
      previewUrl: "https://b.ppy.sh/preview/900005.mp3",
    },
    {
      beatmapsetId: 900006,
      artist: "Example Unit",
      title: "Static Bloom",
      previewUrl: "https://b.ppy.sh/preview/900006.mp3",
    },
    {
      beatmapsetId: 900007,
      artist: "Example Artist",
      title: "Overclock",
      previewUrl: "https://b.ppy.sh/preview/900007.mp3",
    },
  ],
  user: {
    id: 9000001,
    username: "TopAimer",
    avatarUrl: "https://a.ppy.sh/9000001",
    coverUrl: "https://assets.ppy.sh/user-profile-covers/9000001/cover.jpeg",
    countryCode: "RU",
    teamName: "Circle Clickers",
    joinYear: 2018,
    yearsInGame: 8,
  },
  plays: {
    total: 14820,
    previousYearTotal: 12010,
    changePercent: 23,
    byMonth: [1320, 1105, 1290, 980, 1210, 1460, 1880, 1640, 1190, 1250, 1095, 400],
    peakMonth: 6,
    currentMonthPartial: true,
    rulesetShare: 0.97,
    comparison: { percentile: 96, sampleSize: 1850 },
    reliability: "exact",
  },
  hours: { value: 412, comparison: { percentile: 95, sampleSize: 1850 }, reliability: "estimate" },
  topPlays: {
    best: {
      map: map(900001, "Example Artist", "Hyperdrive", "Extra", 7.12),
      pp: 812.4,
      accuracy: 0.9874,
      mods: ["HD", "DT"],
      rank: "S",
      maxCombo: 1844,
      isPerfectCombo: false,
      date: "2026-07-14T19:22:05Z",
    },
    newInTop100: 41,
    newInTop200: 77,
    topCount: 200,
    favouriteMods: [
      { combo: "HDDT", share: 0.42 },
      { combo: "HD", share: 0.25 },
      { combo: "HDHR", share: 0.18 },
      { combo: "", share: 0.15 },
    ],
    comparison: { percentile: 92, sampleSize: 1850 },
    reliability: "exact",
  },
  mostPlayed: {
    map: map(900002, "Another Band", "Loop Song", "Insane", 5.4),
    count: 612,
    reliability: "all_time",
  },
  favourites: {
    mapper: { userId: 1002, name: "ExampleMapper", count: 14 },
    artist: { name: "Example Artist", count: 9 },
    reliability: "estimate",
  },
  rank: {
    current: 1842,
    countryRank: 151,
    topPercent: 0.06,
    history90: Array.from({ length: 90 }, (_, i) => 2600 - i * 8),
    change90: -758,
    peak: { rank: 1790, date: "2026-11-30T00:00:00Z", inYear: true },
    reliability: "last_90_days",
  },
  medals: {
    countInYear: 14,
    rarest: [
      {
        id: 55,
        name: "Example Rare Medal",
        iconUrl: "https://assets.ppy.sh/medals/web/osu-skill-pass-8.png",
        achievedPercent: 0.4,
        date: "2026-03-02T10:00:00Z",
      },
    ],
    comparison: { percentile: 88, sampleSize: 1850 },
    reliability: "exact",
  },
  archetype: {
    id: "speedDemon",
    traits: [
      { key: "dtShare", value: 0.42 },
      { key: "avgBpm", value: 248 },
    ],
    reliability: "estimate",
  },
  extras: {
    replaysWatchedInYear: 3120,
    firstPlaces: 12,
    dailyStreakBest: 64,
    pp: 11240,
    accuracy: 0.9861,
    maximumCombo: 3021,
  },
};

/** Средний игрок: играет и в mania (плейкаунт смешан), без медалей за год. */
export const mockAveragePlayer: WrappedData = {
  ...base,
  slides: [
    "intro",
    "plays",
    "peakMonth",
    "hours",
    "topPlay",
    "newTopPlays",
    "mods",
    "mostPlayed",
    "favourites",
    "rank",
    "archetype",
    "capsule",
    "summary",
  ],
  isShortVersion: false,
  soundtrack: {
    beatmapsetId: 900010,
    artist: "Example Artist",
    title: "Weekend Run",
    previewUrl: "https://b.ppy.sh/preview/900010.mp3",
  },
  playlist: [
    {
      beatmapsetId: 900010,
      artist: "Example Artist",
      title: "Weekend Run",
      previewUrl: "https://b.ppy.sh/preview/900010.mp3",
    },
    {
      beatmapsetId: 900012,
      artist: "Some Vocaloid",
      title: "Rainy Window",
      previewUrl: "https://b.ppy.sh/preview/900012.mp3",
    },
    {
      beatmapsetId: 900013,
      artist: "Example Band",
      title: "Late Bus",
      previewUrl: "https://b.ppy.sh/preview/900013.mp3",
    },
    {
      beatmapsetId: 900014,
      artist: "Example Artist",
      title: "Soft Reset",
      previewUrl: "https://b.ppy.sh/preview/900014.mp3",
    },
  ],
  user: {
    id: 9000002,
    username: "MidnightClicker",
    avatarUrl: "https://a.ppy.sh/9000002",
    coverUrl: "https://assets.ppy.sh/user-profile-covers/9000002/cover.jpeg",
    countryCode: "KZ",
    teamName: null,
    joinYear: 2021,
    yearsInGame: 5,
  },
  plays: {
    total: 2310,
    previousYearTotal: 2840,
    changePercent: -19,
    byMonth: [310, 120, 95, 0, 60, 240, 380, 410, 150, 220, 250, 75],
    peakMonth: 7,
    currentMonthPartial: true,
    rulesetShare: 0.71,
    comparison: { percentile: 58, sampleSize: 1850 },
    reliability: "exact",
  },
  hours: { value: 64, comparison: { percentile: 47, sampleSize: 1850 }, reliability: "estimate" },
  topPlays: {
    best: {
      map: map(900010, "Example Artist", "Weekend Run", "Hard", 4.31),
      pp: 168.2,
      accuracy: 0.9612,
      mods: [],
      rank: "A",
      maxCombo: 702,
      isPerfectCombo: false,
      date: "2026-08-03T21:10:00Z",
    },
    newInTop100: 12,
    newInTop200: 19,
    topCount: 140,
    favouriteMods: [
      { combo: "", share: 0.63 },
      { combo: "HD", share: 0.37 },
    ],
    comparison: null,
    reliability: "exact",
  },
  mostPlayed: {
    map: map(900011, "Some Vocaloid", "Practice Map", "Normal", 2.9),
    count: 88,
    reliability: "all_time",
  },
  favourites: {
    mapper: null,
    artist: { name: "Example Artist", count: 4 },
    reliability: "estimate",
  },
  rank: {
    current: 241330,
    countryRank: 2014,
    topPercent: 7.3,
    history90: Array.from({ length: 90 }, (_, i) => 250000 - i * 97),
    change90: -8670,
    peak: { rank: 231002, date: "2025-06-11T00:00:00Z", inYear: false },
    reliability: "last_90_days",
  },
  medals: null,
  archetype: {
    id: "marathoner",
    traits: [{ key: "peakMonthShare", value: 0.18 }],
    reliability: "estimate",
  },
  extras: {
    replaysWatchedInYear: 4,
    firstPlaces: 0,
    dailyStreakBest: 9,
    pp: 1980,
    accuracy: 0.9433,
    maximumCombo: 1024,
  },
};

/** Новичок: зарегистрировался в 2026, мало игр, короткая версия. */
export const mockNewbie: WrappedData = {
  ...base,
  slides: ["intro", "plays", "summary"],
  isShortVersion: true,
  soundtrack: null,
  playlist: [],
  user: {
    id: 9000003,
    username: "first_circle",
    avatarUrl: "https://a.ppy.sh/9000003",
    coverUrl: "https://assets.ppy.sh/user-profile-covers/default.jpeg",
    countryCode: "BY",
    teamName: null,
    joinYear: 2026,
    yearsInGame: 0,
  },
  plays: {
    total: 37,
    previousYearTotal: null,
    changePercent: null,
    byMonth: [0, 0, 0, 0, 0, 0, 0, 0, 0, 12, 25, 0],
    peakMonth: 10,
    currentMonthPartial: true,
    rulesetShare: 1,
    comparison: null,
    reliability: "exact",
  },
  hours: null,
  topPlays: null,
  mostPlayed: null,
  favourites: null,
  rank: null,
  medals: null,
  archetype: null,
  extras: {
    replaysWatchedInYear: 0,
    firstPlaces: 0,
    dailyStreakBest: 0,
    pp: 0,
    accuracy: 0.8812,
    maximumCombo: 143,
  },
};

/**
 * Длинные ник, карта и маппер (отзыв тестеров 5 дек): проверка вёрстки итоговой карточки.
 * Ник в 15 знаков — максимум osu!.
 */
export const mockLongNames: WrappedData = {
  ...mockTopPlayer,
  user: { ...mockTopPlayer.user, username: "Maximilian_Wolf" },
  mostPlayed: {
    ...mockTopPlayer.mostPlayed!,
    map: map(900002, "Another Band", "Extraordinarily Moskovskie Nights", "Hard", 4.1),
    count: 531,
  },
  favourites: {
    ...mockTopPlayer.favourites!,
    mapper: { userId: 1002, name: "Wonderful_Mappr", count: 9 },
  },
  rank: { ...mockTopPlayer.rank!, current: 21842, topPercent: 1.1 },
  archetype: {
    id: "hiddenEnjoyer",
    traits: [{ key: "hdShare", value: 0.86 }],
    reliability: "estimate",
  },
};

export const allMocks = { mockTopPlayer, mockAveragePlayer, mockNewbie, mockLongNames };
