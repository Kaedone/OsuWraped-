import type { Ruleset } from "@/types/osu-api";
import type { Db } from "./client";

type Key = { userId: number; ruleset: Ruleset; year: number };

/** Запечатанная капсула времени игрока. */
export interface Capsule {
  userId: number;
  ruleset: Ruleset;
  year: number;
  /** 1–3 цели, текст игрока. */
  goals: string[];
  locale: string;
  sealedAt: Date;
  consentAt: Date;
  consentVersion: string;
}

type Row = {
  user_id: number | string;
  ruleset: Ruleset;
  year: number;
  goals: string[] | string;
  locale: string;
  sealed_at: Date | string;
  consent_at: Date | string;
  consent_version: string;
};

const COLUMNS = `user_id, ruleset, year, goals, locale, sealed_at, consent_at, consent_version`;

const toCapsule = (r: Row): Capsule => ({
  userId: Number(r.user_id),
  ruleset: r.ruleset,
  year: Number(r.year),
  goals: typeof r.goals === "string" ? (JSON.parse(r.goals) as string[]) : r.goals,
  locale: r.locale,
  sealedAt: new Date(r.sealed_at),
  consentAt: new Date(r.consent_at),
  consentVersion: r.consent_version,
});

/**
 * Запечатывает капсулу. Одна на игрока и год: если уже есть, ничего не меняет
 * и возвращает false (капсулу не переписать, пока её не достали и не удалили).
 */
export async function sealCapsule(
  db: Db,
  key: Key,
  p: { goals: string[]; locale: string; consentVersion: string },
  now: Date = new Date(),
): Promise<boolean> {
  // Сначала проверяем сами: pg-mem в тестах возвращает строку из RETURNING и при конфликте.
  if (await getCapsule(db, key)) return false;
  const rows = await db.query<{ user_id: number | string }>(
    `INSERT INTO capsules
       (user_id, ruleset, year, goals, locale, sealed_at, consent_at, consent_version)
     VALUES ($1, $2, $3, $4, $5, $6, $6, $7)
     ON CONFLICT (user_id, ruleset, year) DO NOTHING
     RETURNING user_id`,
    [
      key.userId,
      key.ruleset,
      key.year,
      JSON.stringify(p.goals),
      p.locale,
      now.toISOString(),
      p.consentVersion,
    ],
  );
  return rows.length > 0;
}

export async function getCapsule(db: Db, key: Key): Promise<Capsule | null> {
  const rows = await db.query<Row>(
    `SELECT ${COLUMNS} FROM capsules WHERE user_id = $1 AND ruleset = $2 AND year = $3`,
    [key.userId, key.ruleset, key.year],
  );
  return rows.length ? toCapsule(rows[0]) : null;
}

/** Достать бутылку и удалить: стирает капсулу насовсем (отзыв согласия). */
export async function deleteCapsule(db: Db, key: Key): Promise<void> {
  await db.query(`DELETE FROM capsules WHERE user_id = $1 AND ruleset = $2 AND year = $3`, [
    key.userId,
    key.ruleset,
    key.year,
  ]);
}
