import type { Ruleset } from "@/types/osu-api";
import type { Db } from "./client";

type Key = { userId: number; ruleset: Ruleset; year: number };

/** Игрок сам включает или снимает публикацию своего итога в ленте. */
export async function setPublished(
  db: Db,
  key: Key,
  published: boolean,
  now: Date = new Date(),
): Promise<void> {
  if (published) {
    await db.query(
      `INSERT INTO published (user_id, ruleset, year, published_at) VALUES ($1, $2, $3, $4)
       ON CONFLICT (user_id, ruleset, year) DO NOTHING`,
      [key.userId, key.ruleset, key.year, now.toISOString()],
    );
  } else {
    await db.query(`DELETE FROM published WHERE user_id = $1 AND ruleset = $2 AND year = $3`, [
      key.userId,
      key.ruleset,
      key.year,
    ]);
  }
}

export async function isPublished(db: Db, key: Key): Promise<boolean> {
  const rows = await db.query(
    `SELECT 1 AS one FROM published WHERE user_id = $1 AND ruleset = $2 AND year = $3`,
    [key.userId, key.ruleset, key.year],
  );
  return rows.length > 0;
}

/** Опубликованные итоги года, новые первыми. Для будущей ленты. */
export async function listPublished(
  db: Db,
  q: { year: number; ruleset?: Ruleset; limit: number; before?: Date },
): Promise<{ userId: number; ruleset: Ruleset; publishedAt: Date }[]> {
  const rows = await db.query<{
    user_id: number | string;
    ruleset: Ruleset;
    published_at: Date | string;
  }>(
    `SELECT user_id, ruleset, published_at FROM published
     WHERE year = $1 AND ($2::text IS NULL OR ruleset = $2) AND published_at < $3
     ORDER BY published_at DESC
     LIMIT $4`,
    [q.year, q.ruleset ?? null, (q.before ?? new Date("9999-01-01")).toISOString(), q.limit],
  );
  return rows.map((r) => ({
    userId: Number(r.user_id),
    ruleset: r.ruleset,
    publishedAt: new Date(r.published_at),
  }));
}
