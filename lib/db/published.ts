import type { Ruleset } from "@/types/osu-api";
import type { WrappedData } from "@/types/wrapped";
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

/** Публичная ссылка на карточку итога (/s/<токен>). */
export interface SharedCard {
  userId: number;
  ruleset: Ruleset;
  year: number;
  token: string;
  /** Урезанный снимок итога на момент публикации (см. lib/share). */
  card: WrappedData;
  locale: string;
  publishedAt: Date;
  /** Когда игрок дал согласие на распространение и на какую редакцию текста. */
  consentAt: Date;
  consentVersion: string;
}

type SharedRow = {
  user_id: number | string;
  ruleset: Ruleset;
  year: number;
  token: string;
  card: WrappedData | string;
  locale: string | null;
  published_at: Date | string;
  consent_at: Date | string;
  consent_version: string;
};

const toShared = (r: SharedRow): SharedCard => ({
  userId: Number(r.user_id),
  ruleset: r.ruleset,
  year: Number(r.year),
  token: r.token,
  card: typeof r.card === "string" ? (JSON.parse(r.card) as WrappedData) : r.card,
  locale: r.locale ?? "en",
  publishedAt: new Date(r.published_at),
  consentAt: new Date(r.consent_at),
  consentVersion: r.consent_version,
});

const SHARED_COLUMNS = `user_id, ruleset, year, token, card, locale, published_at, consent_at, consent_version`;
/** Публично только строки с карточкой и согласием на распространение. */
const SHARED_READY = `token IS NOT NULL AND card IS NOT NULL AND consent_at IS NOT NULL`;

/**
 * Публикует карточку. Если ссылка уже есть, токен сохраняется, а снимок обновляется:
 * старая ссылка продолжает работать и показывает свежие цифры.
 * consent: новое согласие (дата и редакция текста). Без него остаётся прежнее согласие строки;
 * проверять, что оно есть, должен вызывающий (lib/share).
 * Возвращает действующий токен.
 */
export async function publishCard(
  db: Db,
  key: Key,
  p: {
    token: string;
    card: WrappedData;
    locale: string;
    consent?: { at: Date; version: string };
  },
  now: Date = new Date(),
): Promise<string> {
  const rows = await db.query<{ token: string }>(
    `INSERT INTO published
       (user_id, ruleset, year, published_at, token, card, locale, consent_at, consent_version)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
     ON CONFLICT (user_id, ruleset, year) DO UPDATE SET
       token = COALESCE(published.token, EXCLUDED.token),
       card = EXCLUDED.card,
       locale = EXCLUDED.locale,
       consent_at = COALESCE(EXCLUDED.consent_at, published.consent_at),
       consent_version = COALESCE(EXCLUDED.consent_version, published.consent_version)
     RETURNING token`,
    [
      key.userId,
      key.ruleset,
      key.year,
      now.toISOString(),
      p.token,
      JSON.stringify(p.card),
      p.locale,
      p.consent?.at.toISOString() ?? null,
      p.consent?.version ?? null,
    ],
  );
  return rows[0]?.token ?? p.token;
}

/** Опубликованная карточка по токену или null (ссылку выключили, данные удалены). */
export async function getSharedByToken(db: Db, token: string): Promise<SharedCard | null> {
  const rows = await db.query<SharedRow>(
    `SELECT ${SHARED_COLUMNS} FROM published WHERE token = $1 AND ${SHARED_READY}`,
    [token],
  );
  return rows.length ? toShared(rows[0]) : null;
}

/** Своя публикация (для кнопки «Поделиться ссылкой»): есть ли ссылка и какая. */
export async function getSharedByKey(db: Db, key: Key): Promise<SharedCard | null> {
  const rows = await db.query<SharedRow>(
    `SELECT ${SHARED_COLUMNS} FROM published
     WHERE user_id = $1 AND ruleset = $2 AND year = $3 AND ${SHARED_READY}`,
    [key.userId, key.ruleset, key.year],
  );
  return rows.length ? toShared(rows[0]) : null;
}
