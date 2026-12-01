/**
 * Сырые ответы osu! API v2: только поля, которые использует osu! Wrapped.
 * Источник: заметка T0 (исходники osu-web на 2026-12-01).
 * Все запросы шлём с заголовком `x-api-version: 20240529` (новый формат скоров:
 * моды массивом, дата в `ended_at`, stable-скоры с `legacy_score_id != null`).
 *
 * Контракт: меняется только через тимлида.
 */

export const OSU_API_VERSION_HEADER = { "x-api-version": "20240529" } as const;

export const RULESETS = ["osu", "taiko", "fruits", "mania"] as const;
export type Ruleset = (typeof RULESETS)[number];

export interface ApiMonthCount {
  start_date: string; // "2026-01-01"; месяцы без игр отсутствуют
  count: number;
}

export interface ApiUserStatistics {
  pp: number;
  global_rank: number | null;
  global_rank_percent: number | null; // 0..1, ранг / число игроков с рангом
  country_rank: number | null;
  accuracy: number; // 0..1
  play_count: number;
  play_time: number; // секунды, за всё время
  total_hits: number;
  maximum_combo: number;
  ranked_score: number;
  replays_watched_by_others: number;
  is_ranked: boolean;
  grade_counts: { ss: number; ssh: number; s: number; sh: number; a: number };
  level: { current: number; progress: number };
}

/** GET /me/{ruleset} */
export interface ApiMe {
  id: number;
  username: string;
  avatar_url: string;
  country_code: string;
  cover: { url: string; custom_url: string | null };
  join_date: string;
  team: { id: number; name: string; short_name: string; flag_url: string | null } | null;
  statistics: ApiUserStatistics;
  /** Только в /me: статистика по всем режимам (для доли standard в общем плейкаунте). */
  statistics_rulesets: Partial<Record<Ruleset, ApiUserStatistics>>;
  monthly_playcounts: ApiMonthCount[]; // ВСЕ режимы вместе
  replays_watched_counts: ApiMonthCount[];
  rank_history: { mode: Ruleset; data: number[] } | null; // 90 значений, последнее = сегодня, 0 = без ранга
  rank_highest: { rank: number; updated_at: string } | null;
  user_achievements: { achievement_id: number; achieved_at: string }[];
  daily_challenge_user_stats: { daily_streak_best: number; playcount: number };
}

export interface ApiMod {
  acronym: string; // "HD", "DT", "CL" (CL у stable-скоров, не считать)
  settings?: { speed_change?: number; [k: string]: unknown };
}

export interface ApiBeatmapset {
  id: number;
  artist: string;
  title: string;
  creator: string; // хост мапсета
  user_id: number;
  covers: {
    cover: string;
    "cover@2x": string;
    card: string;
    "card@2x": string;
    list: string;
    slimcover: string;
  };
  preview_url: string; // //b.ppy.sh/preview/{id}.mp3, ~10 с
}

export interface ApiBeatmap {
  id: number;
  beatmapset_id: number;
  version: string;
  mode: Ruleset;
  user_id: number; // маппер этой сложности (может быть гость)
  difficulty_rating: number; // без учёта модов
  total_length: number;
  hit_length?: number; // нет в most_played
  bpm?: number; // нет в most_played; без учёта DT/HT
  ar?: number;
  cs?: number;
}

/** GET /users/{id}/scores/best (до 200 шт., limit<=100 + offset) */
export interface ApiScore {
  id: number;
  pp: number | null;
  accuracy: number; // 0..1
  rank: string;
  max_combo: number;
  ended_at: string;
  mods: ApiMod[];
  legacy_score_id: number | null; // не null = stable
  is_perfect_combo: boolean;
  beatmap: ApiBeatmap;
  beatmapset: ApiBeatmapset;
}

/** GET /users/{id}/beatmapsets/most_played */
export interface ApiMostPlayed {
  beatmap_id: number;
  count: number; // за всё время, во всех режимах
  beatmap: ApiBeatmap;
  beatmapset: ApiBeatmapset;
}

/** Медаль из каталога `data/medals.json` (снят со страницы профиля, в API его нет). */
export interface MedalCatalogEntry {
  id: number;
  slug: string;
  name: string;
  grouping: string;
  ordering: number;
  mode: Ruleset | null; // null = общая медаль
  icon_url: string;
  achieved_count: number;
  achieved_percent: number; // ДОЛЯ 0..1 от всех пользователей, не проценты
}

export interface MedalCatalog {
  source: string;
  captured_at: string;
  medals: MedalCatalogEntry[];
}

/** GET /users/{id}/recent_activity: до 100 последних событий, без ограничения по времени. */
export interface ApiEvent {
  id: number;
  created_at: string;
  type: string; // "rank", "achievement", "rankLost", "beatmapsetUpload", ...
  mode?: string;
  rank?: number;
  scoreRank?: string;
  achievement?: { id: number; name: string; slug: string; grouping: string; mode: string | null };
  beatmap?: { title: string; url: string };
}
