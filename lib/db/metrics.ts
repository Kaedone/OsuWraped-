import type { Ruleset } from "@/types/osu-api";
import type { Comparison } from "@/types/wrapped";
import type { Db } from "./client";

/** Метрики игрока за год, по которым считаем «больше, чем у X% посетителей». */
export interface VisitorMetrics {
  plays: number;
  hours: number;
  newTop200: number;
  medals: number;
}

/** Процентиль показываем только при выборке не меньше этой (см. Comparison в types). */
export const MIN_PERCENTILE_SAMPLE = 200;

/** Белый список колонок: имя метрики никогда не попадает в SQL от пользователя. */
const COLUMNS: Record<keyof VisitorMetrics, string> = {
  plays: "plays",
  hours: "hours",
  newTop200: "new_top200",
  medals: "medals",
};

export async function upsertVisitorMetrics(
  db: Db,
  key: { userId: number; ruleset: Ruleset; year: number },
  m: VisitorMetrics,
  now: Date = new Date(),
): Promise<void> {
  await db.query(
    `INSERT INTO visitor_metrics (user_id, ruleset, year, plays, hours, new_top200, medals, updated_at)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
     ON CONFLICT (user_id, ruleset, year) DO UPDATE SET
       plays = EXCLUDED.plays, hours = EXCLUDED.hours, new_top200 = EXCLUDED.new_top200,
       medals = EXCLUDED.medals, updated_at = EXCLUDED.updated_at`,
    [key.userId, key.ruleset, key.year, m.plays, m.hours, m.newTop200, m.medals, now.toISOString()],
  );
}

/**
 * Доля посетителей того же режима и года со значением строго меньше `value`.
 * null, пока выборка меньше MIN_PERCENTILE_SAMPLE.
 */
export async function getPercentile(
  db: Db,
  q: { ruleset: Ruleset; year: number; metric: keyof VisitorMetrics; value: number },
): Promise<Comparison | null> {
  const column = COLUMNS[q.metric];
  if (!column) throw new Error(`Unknown metric: ${String(q.metric)}`);
  const rows = await db.query<{ total: number | string; below: number | string | null }>(
    `SELECT count(*) AS total, sum(CASE WHEN ${column} < $3 THEN 1 ELSE 0 END) AS below
     FROM visitor_metrics WHERE ruleset = $1 AND year = $2`,
    [q.ruleset, q.year, q.value],
  );
  const total = Number(rows[0]?.total ?? 0);
  if (total < MIN_PERCENTILE_SAMPLE) return null;
  const below = Number(rows[0]?.below ?? 0);
  return { percentile: Math.round((below / total) * 100), sampleSize: total };
}
