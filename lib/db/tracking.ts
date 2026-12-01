import type { Ruleset } from "@/types/osu-api";
import type { Db } from "./client";

/** Отмечает, что игрок открыл сайт: по таким игрокам cron снимает статистику. */
export async function touchTrackedUser(
  db: Db,
  userId: number,
  ruleset: Ruleset,
  now: Date = new Date(),
): Promise<void> {
  await db.query(
    `INSERT INTO tracked_users (user_id, ruleset, first_seen_at, last_seen_at)
     VALUES ($1, $2, $3, $3)
     ON CONFLICT (user_id, ruleset) DO UPDATE SET last_seen_at = EXCLUDED.last_seen_at`,
    [userId, ruleset, now.toISOString()],
  );
}
