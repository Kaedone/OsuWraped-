import type { Ruleset } from "@/types/osu-api";
import type { Db } from "./client";

export interface StatSnapshot {
  userId: number;
  ruleset: Ruleset;
  /** YYYY-MM-DD по UTC. */
  date: string;
  pp: number;
  globalRank: number | null;
  countryRank: number | null;
  playCount: number;
  /** 0..1 */
  accuracy: number;
  /** Секунды за всё время. */
  playTime: number;
}

/** Дата снимка в UTC: YYYY-MM-DD. */
export const snapshotDate = (d: Date): string => d.toISOString().slice(0, 10);

/** Пишет снимок. Второй снимок за тот же день игнорируется. Возвращает true, если записан. */
export async function insertSnapshot(db: Db, s: StatSnapshot): Promise<boolean> {
  const rows = await db.query(
    `INSERT INTO stat_snapshots
       (user_id, ruleset, snapshot_date, pp, global_rank, country_rank, play_count, accuracy, play_time)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
     ON CONFLICT DO NOTHING
     RETURNING user_id`,
    [
      s.userId,
      s.ruleset,
      s.date,
      s.pp,
      s.globalRank,
      s.countryRank,
      s.playCount,
      s.accuracy,
      s.playTime,
    ],
  );
  return rows.length > 0;
}

/**
 * Игроки, у которых ещё нет снимка за дату. Порядок обхода: сначала те, у кого
 * снимков не было вовсе, потом по давности последнего снимка, при равенстве
 * недавние посетители первыми. Так при нехватке лимита никто не застревает надолго.
 */
export async function listUsersDueForSnapshot(
  db: Db,
  date: string,
  limit: number,
): Promise<{ userId: number; ruleset: Ruleset }[]> {
  const rows = await db.query<{ user_id: number | string; ruleset: Ruleset }>(
    `SELECT t.user_id, t.ruleset
     FROM tracked_users t
     LEFT JOIN (
       SELECT user_id, ruleset, max(snapshot_date) AS last_date
       FROM stat_snapshots
       GROUP BY user_id, ruleset
     ) s ON s.user_id = t.user_id AND s.ruleset = t.ruleset
     WHERE s.last_date IS NULL OR s.last_date < $1
     ORDER BY COALESCE(s.last_date, DATE '1970-01-01'), t.last_seen_at DESC
     LIMIT $2`,
    [date, limit],
  );
  return rows.map((r) => ({ userId: Number(r.user_id), ruleset: r.ruleset }));
}

/** Снимки игрока за период включительно, по возрастанию даты. */
export async function getSnapshots(
  db: Db,
  q: { userId: number; ruleset: Ruleset; from: string; to: string },
): Promise<StatSnapshot[]> {
  const rows = await db.query<{
    snapshot_date: string | Date;
    pp: number;
    global_rank: number | null;
    country_rank: number | null;
    play_count: number;
    accuracy: number;
    play_time: number;
  }>(
    `SELECT snapshot_date, pp, global_rank, country_rank, play_count, accuracy, play_time
     FROM stat_snapshots
     WHERE user_id = $1 AND ruleset = $2 AND snapshot_date >= $3 AND snapshot_date <= $4
     ORDER BY snapshot_date`,
    [q.userId, q.ruleset, q.from, q.to],
  );
  return rows.map((r) => ({
    userId: q.userId,
    ruleset: q.ruleset,
    date:
      typeof r.snapshot_date === "string"
        ? r.snapshot_date.slice(0, 10)
        : snapshotDate(r.snapshot_date),
    pp: Number(r.pp),
    globalRank: r.global_rank === null ? null : Number(r.global_rank),
    countryRank: r.country_rank === null ? null : Number(r.country_rank),
    playCount: Number(r.play_count),
    accuracy: Number(r.accuracy),
    playTime: Number(r.play_time),
  }));
}
