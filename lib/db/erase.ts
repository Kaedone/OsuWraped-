import type { Db } from "./client";

/** Все таблицы, где лежат данные игрока. Новую таблицу с user_id добавляй сюда. */
export const USER_TABLES = [
  "sessions",
  "wrapped_cache",
  "tracked_users",
  "stat_snapshots",
  "visitor_metrics",
  "published",
  "capsules",
] as const;

/**
 * «Выйти и удалить мои данные»: стирает сессии, кэш, снимки, метрики и публикации игрока.
 * Всё или ничего (одна транзакция). Повторный вызов безопасен.
 */
export async function deleteAllUserData(db: Db, userId: number): Promise<void> {
  // Одной транзакцией: при сбое посередине не остаётся «полуудалённого» игрока.
  await db.transaction(
    USER_TABLES.map((table) => ({
      text: `DELETE FROM ${table} WHERE user_id = $1`,
      params: [userId],
    })),
  );
}

/**
 * Сколько дней храним данные игрока после последнего визита. Обещано в Политике
 * конфиденциальности (/privacy), так что меняй вместе с текстом в i18n/legal.ts.
 */
export const INACTIVE_RETENTION_DAYS = 365;

/**
 * Стирает всё про игроков, которые не открывали сайт дольше срока хранения и у которых
 * нет живой сессии. Вызывается из ежедневного cron. Возвращает число удалённых игроков.
 */
export async function purgeInactiveUsers(
  db: Db,
  now: Date = new Date(),
  retentionDays: number = INACTIVE_RETENTION_DAYS,
  limit = 500,
): Promise<number> {
  const cutoff = new Date(now.getTime() - retentionDays * 24 * 60 * 60 * 1000);
  // Без HAVING: так запрос понимает и pg-mem в тестах. Игрок с несколькими режимами
  // «свежий», если хотя бы в одном режиме заходил после cutoff.
  const stale = await db.query<{ user_id: string | number }>(
    `SELECT DISTINCT user_id FROM tracked_users WHERE last_seen_at < $1`,
    [cutoff.toISOString()],
  );
  if (stale.length === 0) return 0;
  const fresh = await db.query<{ user_id: string | number }>(
    `SELECT DISTINCT user_id FROM tracked_users WHERE last_seen_at >= $1`,
    [cutoff.toISOString()],
  );
  const alive = await db.query<{ user_id: string | number }>(
    `SELECT DISTINCT user_id FROM sessions WHERE expires_at > $1`,
    [now.toISOString()],
  );
  const keep = new Set([...fresh, ...alive].map((r) => Number(r.user_id)));
  const doomed = stale
    .map((r) => Number(r.user_id))
    .filter((id) => !keep.has(id))
    .slice(0, limit);
  for (const userId of doomed) await deleteAllUserData(db, userId);
  return doomed.length;
}
