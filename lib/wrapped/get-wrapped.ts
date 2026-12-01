import type { Db } from "@/lib/db/client";
import { getCachedWrapped, putCachedWrapped } from "@/lib/db/cache";
import { getPercentile, upsertVisitorMetrics, type VisitorMetrics } from "@/lib/db/metrics";
import { insertSnapshot, snapshotDate } from "@/lib/db/snapshots";
import { touchTrackedUser } from "@/lib/db/tracking";
import type { OsuClient } from "@/lib/osu/client";
import { getBestScores, getFirsts, getMe, getMostPlayed, getUsers } from "@/lib/osu/endpoints";
import {
  CALC_VERSION,
  buildWrapped,
  isComparisonVisible,
  neededUserIds,
  visitorMetrics,
  type WrappedInput,
} from "@/lib/stats";
import { contractProblems } from "@/types/contract";
import type { MedalCatalog, Ruleset } from "@/types/osu-api";
import type { Comparison, WrappedData } from "@/types/wrapped";
import { WRAPPED_YEAR, medalCatalog as defaultCatalog } from "./config";

/**
 * Сборка итога вошедшего игрока (T9): кэш → osu! API → lib/stats → сравнения → кэш.
 * Все зависимости передаются явно, поэтому функция тестируется на pg-mem и фикстурах без сети.
 */
export interface WrappedDeps {
  db: Db;
  /** Клиент с токеном игрока (нужен для GET /me). */
  client: OsuClient;
  now?: () => Date;
  medalCatalog?: MedalCatalog;
  log?: (msg: string, extra?: unknown) => void;
}

export interface WrappedRequest {
  userId: number;
  ruleset: Ruleset;
  year?: number;
}

/** Ответы osu! API, из которых строится итог. Запросы идут подряд через общий ограничитель. */
export async function fetchWrappedInput(
  client: OsuClient,
  ruleset: Ruleset,
  opts: { year: number; now: Date; medalCatalog: MedalCatalog },
): Promise<WrappedInput> {
  const me = await getMe(client, ruleset);
  const best = await getBestScores(client, me.id, ruleset);
  const mostPlayed = await getMostPlayed(client, me.id);
  const firsts = await getFirsts(client, me.id, ruleset);
  const input: WrappedInput = {
    year: opts.year,
    ruleset,
    now: opts.now,
    me,
    best,
    mostPlayed,
    firstsCount: firsts.length,
    medalCatalog: opts.medalCatalog,
  };
  const ids = neededUserIds(input);
  if (ids.length > 0) {
    const users = await getUsers(client, ids);
    input.userNames = Object.fromEntries(users.map((u) => [u.id, u.username]));
  }
  return input;
}

/** Метрики для таблицы visitor_metrics. Нет блока = 0 (так у игроков с короткой версией). */
export function metricsRow(d: WrappedData): VisitorMetrics {
  const m = visitorMetrics(d);
  return {
    plays: m.plays ?? 0,
    hours: m.hours ?? 0,
    newTop200: m.newTopPlays ?? 0,
    medals: m.medals ?? 0,
  };
}

/** Проставляет сравнения «среди открывших сайт» из БД. Ниже 50-го перцентиля или выборка < 200: null. */
export async function addComparisons(
  db: Db,
  d: WrappedData,
  key: { ruleset: Ruleset; year: number },
): Promise<WrappedData> {
  const m = metricsRow(d);
  const cmp = async (
    metric: keyof VisitorMetrics,
    present: boolean,
  ): Promise<Comparison | null> => {
    if (!present) return null;
    const c = await getPercentile(db, { ...key, metric, value: m[metric] });
    return isComparisonVisible(c) ? c : null;
  };
  const [plays, hours, newTop, medals] = await Promise.all([
    cmp("plays", d.plays != null),
    cmp("hours", d.hours != null),
    cmp("newTop200", d.topPlays != null),
    cmp("medals", d.medals != null),
  ]);
  return {
    ...d,
    plays: d.plays && { ...d.plays, comparison: plays },
    hours: d.hours && { ...d.hours, comparison: hours },
    topPlays: d.topPlays && { ...d.topPlays, comparison: newTop },
    medals: d.medals && { ...d.medals, comparison: medals },
  };
}

/**
 * Итог игрока за год. Свежий кэш (та же версия расчётов) отдаётся сразу; иначе ~5–6 запросов
 * к osu!, расчёт, сравнения, запись в кэш, отметка в tracked_users и снимок статистики из /me.
 * Ошибки osu! (OsuApiError) и SessionExpiredError пробрасываются: их показывает страница.
 */
export async function getWrapped(deps: WrappedDeps, req: WrappedRequest): Promise<WrappedData> {
  const now = (deps.now ?? (() => new Date()))();
  const year = req.year ?? WRAPPED_YEAR;
  const log = deps.log ?? ((msg, extra) => console.warn(msg, extra));
  const key = { userId: req.userId, ruleset: req.ruleset, year };

  const cached = await getCachedWrapped(deps.db, { ...key, calcVersion: CALC_VERSION, now });
  if (cached) {
    await touchTrackedUser(deps.db, req.userId, req.ruleset, now);
    return cached;
  }

  const input = await fetchWrappedInput(deps.client, req.ruleset, {
    year,
    now,
    medalCatalog: deps.medalCatalog ?? defaultCatalog,
  });
  if (input.me.id !== req.userId) {
    // Сессия и токен принадлежат разным игрокам: такого быть не должно, данные не смешиваем.
    throw new Error(`session user ${req.userId} != token user ${input.me.id}`);
  }

  const base = buildWrapped(input);
  await upsertVisitorMetrics(deps.db, key, metricsRow(base), now);
  const data = await addComparisons(deps.db, base, { ruleset: req.ruleset, year });

  const problems = contractProblems(data);
  if (problems.length > 0) log("[wrapped] contract problems", { userId: req.userId, problems });

  await putCachedWrapped(deps.db, { ...key, data, now });
  await touchTrackedUser(deps.db, req.userId, req.ruleset, now);
  const s = input.me.statistics;
  await insertSnapshot(deps.db, {
    userId: req.userId,
    ruleset: req.ruleset,
    date: snapshotDate(now),
    pp: s.pp,
    globalRank: s.global_rank,
    countryRank: s.country_rank,
    playCount: s.play_count,
    accuracy: s.accuracy,
    playTime: s.play_time,
  });
  return data;
}
