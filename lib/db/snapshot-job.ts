import type { ApiUserStatistics, Ruleset } from "@/types/osu-api";
import type { Db } from "./client";
import { insertSnapshot, listUsersDueForSnapshot, snapshotDate } from "./snapshots";

/**
 * Рекомендованный ppy лимит 60 запросов в минуту; cron берёт не больше половины,
 * то есть 1 запрос в 2 секунды. Остальное остаётся живым посетителям.
 */
export const SNAPSHOT_MIN_INTERVAL_MS = 2000;

/** Статистика игрока в режиме или null, если игрока нет (удалён, забанен). */
export type FetchStats = (userId: number, ruleset: Ruleset) => Promise<ApiUserStatistics | null>;

export interface SnapshotJobResult {
  date: string;
  written: number;
  skipped: number;
  failed: number;
  /** Почему остановились: всех обошли, кончилось время или API подряд отвечает ошибками. */
  stoppedBy: "done" | "deadline" | "errors";
}

/**
 * Снимает статистику игроков, у которых нет снимка за сегодня, пока не кончится время.
 * Запросы идут строго последовательно с паузой minIntervalMs.
 */
export async function runSnapshotJob(opts: {
  db: Db;
  fetchStats: FetchStats;
  now?: Date;
  /** Время (Date.now()), после которого новые запросы не начинаем. */
  deadline: number;
  maxUsers?: number;
  minIntervalMs?: number;
  maxConsecutiveErrors?: number;
  sleep?: (ms: number) => Promise<void>;
  clock?: () => number;
}): Promise<SnapshotJobResult> {
  const {
    db,
    fetchStats,
    deadline,
    maxUsers = 1000,
    minIntervalMs = SNAPSHOT_MIN_INTERVAL_MS,
    maxConsecutiveErrors = 3,
    sleep = (ms) => new Promise((r) => setTimeout(r, ms)),
    clock = Date.now,
  } = opts;
  const date = snapshotDate(opts.now ?? new Date());
  const result: SnapshotJobResult = { date, written: 0, skipped: 0, failed: 0, stoppedBy: "done" };

  const due = await listUsersDueForSnapshot(db, date, maxUsers);
  let consecutiveErrors = 0;
  let lastRequestAt = -Infinity;

  for (const { userId, ruleset } of due) {
    const wait = Math.max(0, lastRequestAt + minIntervalMs - clock());
    if (clock() + wait >= deadline) {
      result.stoppedBy = "deadline";
      break;
    }
    if (wait > 0) await sleep(wait);
    lastRequestAt = clock();

    try {
      const stats = await fetchStats(userId, ruleset);
      consecutiveErrors = 0;
      if (!stats) {
        result.skipped++;
        continue;
      }
      const written = await insertSnapshot(db, {
        userId,
        ruleset,
        date,
        pp: stats.pp,
        globalRank: stats.global_rank,
        countryRank: stats.country_rank,
        playCount: stats.play_count,
        accuracy: stats.accuracy,
        playTime: stats.play_time,
      });
      if (written) result.written++;
      else result.skipped++;
    } catch (err) {
      console.error("[snapshot-job]", userId, ruleset, err);
      result.failed++;
      if (++consecutiveErrors >= maxConsecutiveErrors) {
        result.stoppedBy = "errors";
        break;
      }
    }
  }
  return result;
}
