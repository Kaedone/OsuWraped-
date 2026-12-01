/**
 * Блоки WrappedData по слайдам. Каждая функция чистая и возвращает null,
 * если данных для слайда нет (нули на экране не рисуем).
 * Правила взяты из заметки по API (osu-wrapped/api-notes.md).
 */

import type { ApiBeatmap, ApiBeatmapset, ApiScore, Ruleset } from "@/types/osu-api";
import type { MapRef, WrappedData } from "@/types/wrapped";
import type { WrappedInput } from "./input";
import { displayMods, modComboKey } from "./mods";
import { absoluteUrl, argMax, monthsOfYear, mostCommon, round, sum, utcYear } from "./util";

type Block<K extends keyof WrappedData> = NonNullable<WrappedData[K]>;

// ---------- общие ----------

/** Скоры года из топ-200, по убыванию pp. */
export function scoresOfYear(best: ApiScore[], year: number, ruleset: Ruleset): ApiScore[] {
  return sortByPp(best).filter((s) => utcYear(s.ended_at) === year && s.beatmap.mode === ruleset);
}

export function sortByPp(best: ApiScore[]): ApiScore[] {
  return [...best].sort((a, b) => (b.pp ?? 0) - (a.pp ?? 0));
}

/**
 * Id гостевых мапперов, чьи ники нужны для слайдов (топ-плей, любимая карта, маппер года).
 * Не больше 3 штук: сборка запрашивает их одним GET /users?ids[]=… и кладёт в `userNames`.
 */
export function neededUserIds(input: WrappedInput): number[] {
  const ids: number[] = [];
  const guest = (b: ApiBeatmap, bs: ApiBeatmapset) => {
    if (b.user_id !== bs.user_id) ids.push(b.user_id);
  };
  const ofYear = scoresOfYear(input.best, input.year, input.ruleset);
  if (ofYear[0]) guest(ofYear[0].beatmap, ofYear[0].beatmapset);
  const mp = pickMostPlayed(input);
  if (mp) guest(mp.beatmap, mp.beatmapset);
  const fav = favouriteMapper(ofYear);
  if (fav) guest(fav.item.beatmap, fav.item.beatmapset);
  return [...new Set(ids)];
}

export function mapRef(
  beatmap: ApiBeatmap,
  beatmapset: ApiBeatmapset,
  userNames: Record<number, string> = {},
): MapRef {
  const isHost = beatmap.user_id === beatmapset.user_id;
  const guestName = userNames[beatmap.user_id];
  // Ник гостя неизвестен: честнее показать хоста мапсета, чем пустое имя.
  const [mapperId, mapperName] =
    isHost || guestName
      ? [beatmap.user_id, isHost ? beatmapset.creator : guestName]
      : [beatmapset.user_id, beatmapset.creator];
  return {
    beatmapId: beatmap.id,
    beatmapsetId: beatmapset.id,
    artist: beatmapset.artist,
    title: beatmapset.title,
    version: beatmap.version,
    mapperName,
    mapperId,
    starRating: round(beatmap.difficulty_rating, 2),
    coverUrl: absoluteUrl(beatmapset.covers["cover@2x"]),
    previewUrl: absoluteUrl(beatmapset.preview_url),
  };
}

/** Доля выбранного режима в общем плейкаунте за всё время (0..1). Нет данных = 1. */
export function rulesetShare(input: WrappedInput): number {
  const rs = input.me.statistics_rulesets ?? {};
  const all = sum(Object.values(rs).map((s) => s?.play_count ?? 0));
  if (all <= 0) return 1;
  return (rs[input.ruleset]?.play_count ?? 0) / all;
}

// ---------- слайд 1 ----------

export function userBlock(input: WrappedInput): WrappedData["user"] {
  const { me, year } = input;
  const joinYear = utcYear(me.join_date);
  return {
    id: me.id,
    username: me.username,
    avatarUrl: me.avatar_url,
    coverUrl: me.cover.custom_url ?? me.cover.url,
    countryCode: me.country_code,
    teamName: me.team?.name ?? null,
    joinYear,
    yearsInGame: Math.max(0, year - joinYear),
  };
}

// ---------- слайды 2–3 ----------

export function playsBlock(input: WrappedInput): Block<"plays"> | null {
  const { me, year, now } = input;
  const byMonth = monthsOfYear(me.monthly_playcounts, year);
  const total = sum(byMonth);
  if (total <= 0) return null;

  const joinedThisYear = utcYear(me.join_date) >= year;
  const prev = sum(monthsOfYear(me.monthly_playcounts, year - 1));
  const previousYearTotal = joinedThisYear ? null : prev;
  const changePercent =
    previousYearTotal && previousYearTotal > 0
      ? Math.round((total / previousYearTotal - 1) * 100)
      : null;

  return {
    total,
    previousYearTotal,
    changePercent,
    byMonth,
    peakMonth: argMax(byMonth),
    currentMonthPartial: now.getUTCFullYear() === year,
    rulesetShare: round(rulesetShare(input), 3),
    comparison: null,
    reliability: "exact",
  };
}

// ---------- слайд 4 ----------

/**
 * Часы ≈ игры режима за год × личные секунды на игру.
 * Секунды на игру = play_time / play_count режима за всё время; фолбэк: средняя
 * hit_length топ-скоров (с учётом скорости не правим: это грубый запасной вариант).
 */
export function hoursBlock(input: WrappedInput, playsTotal: number): Block<"hours"> | null {
  if (playsTotal <= 0) return null;
  const st = input.me.statistics;
  let secPerPlay = st.play_count > 0 ? st.play_time / st.play_count : 0;
  if (secPerPlay <= 0) {
    const lengths = input.best.map((s) => s.beatmap.hit_length ?? s.beatmap.total_length);
    secPerPlay = lengths.length ? sum(lengths) / lengths.length : 0;
  }
  const value = Math.round((playsTotal * rulesetShare(input) * secPerPlay) / 3600);
  if (value <= 0) return null;
  return { value, comparison: null, reliability: "estimate" };
}

// ---------- слайды 5–7 ----------

export function topPlaysBlock(input: WrappedInput): Block<"topPlays"> | null {
  const { year, ruleset } = input;
  const all = sortByPp(input.best.filter((s) => s.beatmap.mode === ruleset));
  const ofYear = all.filter((s) => utcYear(s.ended_at) === year);
  if (ofYear.length === 0) return null;

  const top = ofYear[0];
  const isYear = (s: ApiScore) => utcYear(s.ended_at) === year;

  const combos = new Map<string, number>();
  for (const s of ofYear) {
    const k = modComboKey(s.mods);
    combos.set(k, (combos.get(k) ?? 0) + 1);
  }
  const favouriteMods = [...combos.entries()]
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .map(([combo, n]) => ({ combo, share: round(n / ofYear.length, 3) }));

  return {
    best: {
      map: mapRef(top.beatmap, top.beatmapset, input.userNames),
      pp: round(top.pp ?? 0, 1),
      accuracy: round(top.accuracy, 4),
      mods: displayMods(top.mods),
      rank: top.rank,
      maxCombo: top.max_combo,
      isPerfectCombo: top.is_perfect_combo,
      date: top.ended_at,
    },
    newInTop100: all.slice(0, 100).filter(isYear).length,
    newInTop200: all.slice(0, 200).filter(isYear).length,
    topCount: Math.min(all.length, 200),
    favouriteMods,
    comparison: null,
    reliability: "exact",
  };
}

// ---------- слайд 8 ----------

function pickMostPlayed(input: WrappedInput) {
  return input.mostPlayed
    .filter((m) => m.beatmap.mode === input.ruleset && m.count > 0)
    .sort((a, b) => b.count - a.count)[0];
}

export function mostPlayedBlock(input: WrappedInput): Block<"mostPlayed"> | null {
  const mp = pickMostPlayed(input);
  if (!mp) return null;
  return {
    map: mapRef(mp.beatmap, mp.beatmapset, input.userNames),
    count: mp.count,
    reliability: "all_time",
  };
}

// ---------- слайд 9 ----------

/** Минимум скоров года на одного маппера/артиста, чтобы называть его «любимым». */
export const FAVOURITE_MIN_COUNT = 2;

/** Маппер года: группируем по маппер этой сложности (гость тоже считается). */
function favouriteMapper(ofYear: ApiScore[]) {
  const m = mostCommon(ofYear, (s) => s.beatmap.user_id);
  return m && m.count >= FAVOURITE_MIN_COUNT ? m : null;
}

export function favouritesBlock(input: WrappedInput): Block<"favourites"> | null {
  const ofYear = scoresOfYear(input.best, input.year, input.ruleset);

  const m = favouriteMapper(ofYear);
  let mapper: NonNullable<WrappedData["favourites"]>["mapper"] = null;
  if (m) {
    const { beatmap, beatmapset } = m.item;
    const name =
      input.userNames?.[beatmap.user_id] ??
      (beatmap.user_id === beatmapset.user_id ? beatmapset.creator : undefined);
    // Ник гостя не запросили: лучше не показать маппера, чем приписать карты хосту.
    if (name) mapper = { userId: beatmap.user_id, name, count: m.count };
  }

  const a = mostCommon(ofYear, (s) => s.beatmapset.artist.toLowerCase());
  const artist =
    a && a.count >= FAVOURITE_MIN_COUNT ? { name: a.item.beatmapset.artist, count: a.count } : null;
  if (!mapper && !artist) return null;
  return { mapper, artist, reliability: "estimate" };
}

// ---------- слайд 10 ----------

export function rankBlock(input: WrappedInput): Block<"rank"> | null {
  const { me, year } = input;
  const st = me.statistics;
  const raw = me.rank_history?.data ?? [];
  const history90 = [...new Array<number>(Math.max(0, 90 - raw.length)).fill(0), ...raw.slice(-90)];
  const ranked = history90.filter((r) => r > 0);
  if (!st.is_ranked || ranked.length === 0) return null;

  const current = st.global_rank ?? ranked.at(-1) ?? null;
  const change90 = current != null && ranked.length > 1 ? current - ranked[0] : null;
  const peak = me.rank_highest
    ? {
        rank: me.rank_highest.rank,
        date: me.rank_highest.updated_at,
        inYear: utcYear(me.rank_highest.updated_at) === year,
      }
    : null;

  return {
    current,
    countryRank: st.country_rank,
    // 3 значащие цифры: у топ-100 это 0.0013%, округление до сотых дало бы 0.
    topPercent:
      st.global_rank_percent != null ? Number((st.global_rank_percent * 100).toPrecision(3)) : null,
    history90,
    change90,
    peak,
    reliability: "last_90_days",
  };
}

// ---------- слайд 11 ----------

export function medalsBlock(input: WrappedInput): Block<"medals"> | null {
  const ofYear = input.me.user_achievements.filter((a) => utcYear(a.achieved_at) === input.year);
  if (ofYear.length === 0) return null;
  const catalog = new Map(input.medalCatalog.medals.map((m) => [m.id, m]));
  const rarest = ofYear
    .flatMap((a) => {
      const m = catalog.get(a.achievement_id);
      return m ? [{ m, date: a.achieved_at }] : [];
    })
    .sort((x, y) => x.m.achieved_percent - y.m.achieved_percent || x.m.id - y.m.id)
    .slice(0, 3)
    .map(({ m, date }) => ({
      id: m.id,
      name: m.name,
      iconUrl: m.icon_url,
      achievedPercent: round(m.achieved_percent * 100, 2),
      date,
    }));
  return { countInYear: ofYear.length, rarest, comparison: null, reliability: "exact" };
}

// ---------- запасные факты ----------

export function extrasBlock(input: WrappedInput): WrappedData["extras"] {
  const { me } = input;
  return {
    replaysWatchedInYear: sum(monthsOfYear(me.replays_watched_counts, input.year)),
    firstPlaces: input.firstsCount ?? 0,
    dailyStreakBest: me.daily_challenge_user_stats?.daily_streak_best ?? 0,
    pp: round(me.statistics.pp, 2),
    accuracy: round(me.statistics.accuracy, 4),
    maximumCombo: me.statistics.maximum_combo,
  };
}
