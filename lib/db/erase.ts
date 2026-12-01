import type { Db } from "./client";

/** Все таблицы, где лежат данные игрока. Новую таблицу с user_id добавляй сюда. */
export const USER_TABLES = [
  "sessions",
  "wrapped_cache",
  "tracked_users",
  "stat_snapshots",
  "visitor_metrics",
  "published",
] as const;

/**
 * «Выйти и удалить мои данные»: стирает сессии, кэш, снимки, метрики и публикации игрока.
 * Повторный вызов безопасен.
 */
export async function deleteAllUserData(db: Db, userId: number): Promise<void> {
  for (const table of USER_TABLES) {
    await db.query(`DELETE FROM ${table} WHERE user_id = $1`, [userId]);
  }
}
