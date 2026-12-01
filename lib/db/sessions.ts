import type { Db } from "./client";

/**
 * Сессии входа через osu!. Токены приходят сюда уже зашифрованными
 * (шифрование и cookie делает lib/auth), база видит только шифротекст.
 */
export interface SessionRecord {
  id: string;
  userId: number;
  accessTokenEnc: string;
  refreshTokenEnc: string;
  accessExpiresAt: Date;
  expiresAt: Date;
}

type Row = {
  id: string;
  user_id: number | string;
  access_token_enc: string;
  refresh_token_enc: string;
  access_expires_at: Date | string;
  expires_at: Date | string;
};

const toRecord = (r: Row): SessionRecord => ({
  id: r.id,
  userId: Number(r.user_id),
  accessTokenEnc: r.access_token_enc,
  refreshTokenEnc: r.refresh_token_enc,
  accessExpiresAt: new Date(r.access_expires_at),
  expiresAt: new Date(r.expires_at),
});

export async function createSession(db: Db, s: SessionRecord): Promise<void> {
  await db.query(
    `INSERT INTO sessions (id, user_id, access_token_enc, refresh_token_enc, access_expires_at, expires_at)
     VALUES ($1, $2, $3, $4, $5, $6)`,
    [
      s.id,
      s.userId,
      s.accessTokenEnc,
      s.refreshTokenEnc,
      s.accessExpiresAt.toISOString(),
      s.expiresAt.toISOString(),
    ],
  );
}

/** Живая сессия по id или null (просроченная считается отсутствующей). */
export async function getSession(
  db: Db,
  id: string,
  now: Date = new Date(),
): Promise<SessionRecord | null> {
  const rows = await db.query<Row>(
    `SELECT id, user_id, access_token_enc, refresh_token_enc, access_expires_at, expires_at
     FROM sessions WHERE id = $1 AND expires_at > $2`,
    [id, now.toISOString()],
  );
  return rows.length ? toRecord(rows[0]) : null;
}

/** После refresh: новые зашифрованные токены и срок access-токена. */
export async function updateSessionTokens(
  db: Db,
  id: string,
  t: { accessTokenEnc: string; refreshTokenEnc: string; accessExpiresAt: Date },
): Promise<void> {
  await db.query(
    `UPDATE sessions SET access_token_enc = $2, refresh_token_enc = $3, access_expires_at = $4
     WHERE id = $1`,
    [id, t.accessTokenEnc, t.refreshTokenEnc, t.accessExpiresAt.toISOString()],
  );
}

/** Отмечает активность сессии (для статистики и будущей чистки неактивных). */
export async function touchSession(db: Db, id: string, now: Date = new Date()): Promise<void> {
  await db.query(`UPDATE sessions SET last_seen_at = $2 WHERE id = $1`, [id, now.toISOString()]);
}

/** Выход со всех устройств: все сессии игрока. */
export async function deleteUserSessions(db: Db, userId: number): Promise<void> {
  await db.query(`DELETE FROM sessions WHERE user_id = $1`, [userId]);
}

export async function deleteSession(db: Db, id: string): Promise<void> {
  await db.query(`DELETE FROM sessions WHERE id = $1`, [id]);
}

export async function purgeExpiredSessions(db: Db, now: Date = new Date()): Promise<number> {
  const rows = await db.query(`DELETE FROM sessions WHERE expires_at <= $1 RETURNING id`, [
    now.toISOString(),
  ]);
  return rows.length;
}
