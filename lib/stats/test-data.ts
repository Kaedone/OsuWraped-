/**
 * Синтетические сырые ответы API для тестов lib/stats, пока нет живых фикстур (mocks/fixtures/).
 * Игроки вымышленные. Когда фикстуры появятся, тесты на них добавятся рядом.
 */

import type {
  ApiMe,
  ApiMod,
  ApiMostPlayed,
  ApiScore,
  ApiUserStatistics,
  MedalCatalog,
  Ruleset,
} from "@/types/osu-api";
import medals from "@/data/medals.json";
import type { WrappedInput } from "./input";

export const medalCatalog = medals as MedalCatalog;

export function stats(over: Partial<ApiUserStatistics> = {}): ApiUserStatistics {
  return {
    pp: 5000,
    global_rank: 20000,
    global_rank_percent: 0.006,
    country_rank: 1500,
    accuracy: 0.975,
    play_count: 40000,
    play_time: 40000 * 120,
    total_hits: 10_000_000,
    maximum_combo: 2000,
    ranked_score: 1e10,
    replays_watched_by_others: 100,
    is_ranked: true,
    grade_counts: { ss: 10, ssh: 5, s: 300, sh: 200, a: 900 },
    level: { current: 100, progress: 50 },
    ...over,
  };
}

let nextId = 1;

export function score(o: {
  pp: number;
  date: string;
  mods?: string[] | ApiMod[];
  bpm?: number;
  stars?: number;
  length?: number;
  accuracy?: number;
  mapper?: { id: number; name: string; guest?: boolean };
  artist?: string;
  mode?: Ruleset;
  ar?: number;
}): ApiScore {
  const id = nextId++;
  const mods = (o.mods ?? []).map((m) => (typeof m === "string" ? { acronym: m } : m));
  const host = o.mapper && !o.mapper.guest ? o.mapper : { id: 500, name: "HostMapper" };
  return {
    id,
    pp: o.pp,
    accuracy: o.accuracy ?? 0.97,
    rank: "S",
    max_combo: 800,
    ended_at: o.date,
    mods,
    legacy_score_id: mods.some((m) => m.acronym === "CL") ? id : null,
    is_perfect_combo: false,
    beatmap: {
      id: 10000 + id,
      beatmapset_id: 20000 + id,
      version: "Insane",
      mode: o.mode ?? "osu",
      user_id: o.mapper?.id ?? host.id,
      difficulty_rating: o.stars ?? 5.5,
      total_length: (o.length ?? 150) + 10,
      hit_length: o.length ?? 150,
      bpm: o.bpm ?? 180,
      ar: o.ar ?? 9,
      cs: 4,
    },
    beatmapset: {
      id: 20000 + id,
      artist: o.artist ?? `Artist ${id}`,
      title: `Song ${id}`,
      creator: host.name,
      user_id: host.id,
      covers: {
        cover: "",
        "cover@2x": `https://assets.ppy.sh/beatmaps/${20000 + id}/covers/cover@2x.jpg`,
        card: "",
        "card@2x": "",
        list: "",
        slimcover: "",
      },
      preview_url: `//b.ppy.sh/preview/${20000 + id}.mp3`,
    },
  };
}

export function mostPlayed(count: number, mode: Ruleset = "osu"): ApiMostPlayed {
  const s = score({ pp: 0, date: "2020-01-01T00:00:00Z", mode });
  return { beatmap_id: s.beatmap.id, count, beatmap: s.beatmap, beatmapset: s.beatmapset };
}

/** Помесячный плейкаунт: { "2026-03": 100 } → формат API (месяцы без игр пропущены). */
export function months(m: Record<string, number>) {
  return Object.entries(m).map(([k, count]) => ({ start_date: `${k}-01`, count }));
}

export function me(over: Partial<ApiMe> = {}): ApiMe {
  const st = over.statistics ?? stats();
  return {
    id: 1234,
    username: "TestPlayer",
    avatar_url: "https://a.ppy.sh/1234",
    country_code: "RU",
    cover: { url: "https://assets.ppy.sh/user-profile-covers/1234/a.jpeg", custom_url: null },
    join_date: "2019-05-01T12:00:00Z",
    team: null,
    statistics: st,
    statistics_rulesets: { osu: st },
    monthly_playcounts: months({ "2025-06": 1000, "2026-01": 300, "2026-07": 900, "2026-11": 400 }),
    replays_watched_counts: months({ "2026-02": 3, "2026-08": 4, "2025-01": 50 }),
    rank_history: { mode: "osu", data: Array.from({ length: 90 }, (_, i) => 21000 - i * 10) },
    rank_highest: { rank: 18000, updated_at: "2026-09-10T00:00:00Z" },
    user_achievements: [
      { achievement_id: 1, achieved_at: "2026-03-01T00:00:00Z" },
      { achievement_id: 2, achieved_at: "2025-03-01T00:00:00Z" },
    ],
    daily_challenge_user_stats: { daily_streak_best: 12, playcount: 40 },
    ...over,
  };
}

export function input(over: Partial<WrappedInput> = {}): WrappedInput {
  return {
    year: 2026,
    ruleset: "osu",
    now: new Date("2026-12-15T12:00:00Z"),
    me: me(),
    best: [
      score({ pp: 400, date: "2026-07-14T19:00:00Z", mods: ["HD", "DT", "CL"], bpm: 200 }),
      score({ pp: 380, date: "2025-03-01T00:00:00Z", mods: ["HR"] }),
      score({ pp: 350, date: "2026-02-01T00:00:00Z", mods: ["NC", "HD"], bpm: 190 }),
      score({ pp: 300, date: "2026-05-01T00:00:00Z", mods: [] }),
    ],
    mostPlayed: [mostPlayed(50, "taiko"), mostPlayed(30)],
    firstsCount: 2,
    medalCatalog,
    ...over,
  };
}
