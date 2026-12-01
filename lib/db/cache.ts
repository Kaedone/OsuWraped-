import type { Ruleset } from "@/types/osu-api";
import type { WrappedData } from "@/types/wrapped";
import type { Db } from "./client";

/** Сколько живёт готовый итог в кэше. */
export const WRAPPED_CACHE_TTL_MS = 24 * 60 * 60 * 1000;

export type WrappedKey = { userId: number; ruleset: Ruleset; year: number };

/**
 * Свежий итог из кэша или null. Итог старше 24 часов или посчитанный
 * другой версией расчётов считается отсутствующим.
 */
export async function getCachedWrapped(
  db: Db,
  key: WrappedKey & { calcVersion: string; now?: Date },
): Promise<WrappedData | null> {
  const freshSince = new Date((key.now ?? new Date()).getTime() - WRAPPED_CACHE_TTL_MS);
  const rows = await db.query<{ data: WrappedData | string }>(
    `SELECT data FROM wrapped_cache
     WHERE user_id = $1 AND ruleset = $2 AND year = $3 AND calc_version = $4 AND created_at > $5`,
    [key.userId, key.ruleset, key.year, key.calcVersion, freshSince.toISOString()],
  );
  if (rows.length === 0) return null;
  const { data } = rows[0];
  return typeof data === "string" ? (JSON.parse(data) as WrappedData) : data;
}

/** Кладёт итог в кэш (перезаписывает прежний для того же игрока, режима и года). */
export async function putCachedWrapped(
  db: Db,
  key: WrappedKey & { data: WrappedData; now?: Date },
): Promise<void> {
  await db.query(
    `INSERT INTO wrapped_cache (user_id, ruleset, year, data, calc_version, created_at)
     VALUES ($1, $2, $3, $4, $5, $6)
     ON CONFLICT (user_id, ruleset, year)
     DO UPDATE SET data = EXCLUDED.data, calc_version = EXCLUDED.calc_version,
                   created_at = EXCLUDED.created_at`,
    [
      key.userId,
      key.ruleset,
      key.year,
      JSON.stringify(key.data),
      key.data.calcVersion,
      (key.now ?? new Date()).toISOString(),
    ],
  );
}

/** Удаляет протухшие итоги. Возвращает число удалённых строк. */
export async function purgeExpiredWrapped(db: Db, now: Date = new Date()): Promise<number> {
  const rows = await db.query(
    `DELETE FROM wrapped_cache WHERE created_at <= $1 RETURNING user_id`,
    [new Date(now.getTime() - WRAPPED_CACHE_TTL_MS).toISOString()],
  );
  return rows.length;
}
