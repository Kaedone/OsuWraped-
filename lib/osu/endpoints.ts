import type { ApiEvent, ApiMe, ApiMostPlayed, ApiScore, ApiUserStatistics, Ruleset } from "@/types";
import type { OsuClient } from "./client";
import { OsuApiError } from "./errors";

/**
 * Функции под каждый эндпоинт из api-notes.md. Режим всегда передаётся явно.
 * GET /me работает только с токеном игрока (scope identify), остальное и с токеном приложения.
 */

/** GET /me/{ruleset}: профиль вошедшего игрока со statistics_rulesets. */
export function getMe(client: OsuClient, ruleset: Ruleset): Promise<ApiMe> {
  return client.get<ApiMe>(`/me/${ruleset}`);
}

/**
 * GET /users/{id}/{ruleset}: публичный профиль. В отличие от /me тут нет statistics_rulesets,
 * их отдаёт getUsers.
 */
export function getUser(
  client: OsuClient,
  userId: number,
  ruleset: Ruleset,
): Promise<Omit<ApiMe, "statistics_rulesets">> {
  return client.get(`/users/${userId}/${ruleset}`, { key: "id" });
}

/**
 * Статистика игрока в режиме (для снимков cron). null, если игрока нет или он restricted (404),
 * или у него нет статистики в этом режиме.
 */
export async function getUserStatistics(
  client: OsuClient,
  userId: number,
  ruleset: Ruleset,
): Promise<ApiUserStatistics | null> {
  try {
    const user = await getUser(client, userId, ruleset);
    return user.statistics ?? null;
  } catch (err) {
    if (err instanceof OsuApiError && err.isNotFound) return null;
    throw err;
  }
}

/** GET /users/{id}/scores/best: до 200 лучших скоров (две страницы по 100). */
export async function getBestScores(
  client: OsuClient,
  userId: number,
  ruleset: Ruleset,
  max = 200,
): Promise<ApiScore[]> {
  const out: ApiScore[] = [];
  for (let offset = 0; offset < max; offset += 100) {
    const limit = Math.min(100, max - offset);
    const page = await client.get<ApiScore[]>(`/users/${userId}/scores/best`, {
      mode: ruleset,
      limit,
      offset,
    });
    out.push(...page);
    if (page.length < limit) break; // дальше пусто, второй запрос не нужен
  }
  return out;
}

/** GET /users/{id}/beatmapsets/most_played: за всё время и во всех режимах. */
export function getMostPlayed(
  client: OsuClient,
  userId: number,
  limit = 100,
): Promise<ApiMostPlayed[]> {
  return client.get<ApiMostPlayed[]>(`/users/${userId}/beatmapsets/most_played`, { limit });
}

/** GET /users/{id}/scores/firsts: текущие первые места. */
export function getFirsts(
  client: OsuClient,
  userId: number,
  ruleset: Ruleset,
  limit = 100,
): Promise<ApiScore[]> {
  return client.get<ApiScore[]>(`/users/${userId}/scores/firsts`, { mode: ruleset, limit });
}

/** GET /users/{id}/recent_activity: последние 100 событий без ограничения по времени. */
export function getRecentActivity(
  client: OsuClient,
  userId: number,
  limit = 100,
): Promise<ApiEvent[]> {
  return client.get<ApiEvent[]>(`/users/${userId}/recent_activity`, { limit });
}

export interface ApiUserCompact {
  id: number;
  username: string;
  avatar_url: string;
  country_code: string;
}

/** GET /users?ids[]=: ники мапперов и т.п., пачками по 50 id. */
export async function getUsers(client: OsuClient, ids: number[]): Promise<ApiUserCompact[]> {
  const unique = [...new Set(ids)];
  const out: ApiUserCompact[] = [];
  for (let i = 0; i < unique.length; i += 50) {
    const chunk = unique.slice(i, i + 50);
    const res = await client.get<{ users: ApiUserCompact[] }>("/users", { ids: chunk });
    out.push(...res.users);
  }
  return out;
}

/** Все сырые ответы для одного итога года (~6–7 запросов). */
export interface WrappedRaw {
  ruleset: Ruleset;
  fetched_at: string;
  me: ApiMe;
  best: ApiScore[];
  mostPlayed: ApiMostPlayed[];
  firsts: ApiScore[];
  recentActivity: ApiEvent[];
}

/**
 * Собирает всё для итога вошедшего игрока. client должен быть с токеном игрока (для /me).
 * Запросы идут последовательно: всё равно упираются в ограничитель 1 в секунду.
 */
export async function fetchWrappedRaw(client: OsuClient, ruleset: Ruleset): Promise<WrappedRaw> {
  const me = await getMe(client, ruleset);
  const best = await getBestScores(client, me.id, ruleset);
  const mostPlayed = await getMostPlayed(client, me.id);
  const firsts = await getFirsts(client, me.id, ruleset);
  const recentActivity = await getRecentActivity(client, me.id);
  return {
    ruleset,
    fetched_at: new Date().toISOString(),
    me,
    best,
    mostPlayed,
    firsts,
    recentActivity,
  };
}
