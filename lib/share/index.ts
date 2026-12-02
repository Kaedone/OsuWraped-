import { randomBytes } from "node:crypto";
import type { Db } from "@/lib/db/client";
import { getCachedWrapped } from "@/lib/db/cache";
import {
  getSharedByKey,
  getSharedByToken,
  publishCard,
  setPublished,
  type SharedCard,
} from "@/lib/db/published";
import { CALC_VERSION } from "@/lib/stats";
import type { Ruleset } from "@/types/osu-api";
import { cardSnapshot } from "./card-snapshot";

export { cardSnapshot } from "./card-snapshot";
export type { SharedCard } from "@/lib/db/published";

/**
 * Ссылка «А какой год был у тебя?» (T9): игрок сам публикует итоговую карточку и получает
 * /s/<токен>. Токен случайный (128 бит), по нему нельзя узнать игрока или перебрать ссылки.
 * Выключение стирает публикацию, «удалить мои данные» тоже (таблица published в lib/db/erase).
 */

export const SHARE_PATH = "/s";

/** 16 случайных байт в base64url: 22 символа. */
export function newShareToken(): string {
  return randomBytes(16).toString("base64url");
}

const TOKEN_RE = /^[A-Za-z0-9_-]{22}$/;

/** Похоже ли на наш токен (мусор отсекаем без запроса к базе). */
export function isShareToken(value: unknown): value is string {
  return typeof value === "string" && TOKEN_RE.test(value);
}

export function sharePath(token: string): string {
  return `${SHARE_PATH}/${token}`;
}

export type ShareKey = { userId: number; ruleset: Ruleset; year: number };

/**
 * Публикует карточку своего итога. Берёт итог из кэша (его собирает /year); если итога нет,
 * возвращает null: сначала нужно открыть свои итоги.
 */
export async function shareMyYear(
  db: Db,
  key: ShareKey,
  opts: { locale: string; now?: Date; token?: string },
): Promise<SharedCard | null> {
  const now = opts.now ?? new Date();
  const data = await getCachedWrapped(db, { ...key, calcVersion: CALC_VERSION, now });
  if (!data) return null;
  await publishCard(
    db,
    key,
    { token: opts.token ?? newShareToken(), card: cardSnapshot(data), locale: opts.locale },
    now,
  );
  return getSharedByKey(db, key);
}

/** Выключает ссылку: публикация удаляется целиком, старый токен перестаёт работать. */
export async function unshareMyYear(db: Db, key: ShareKey): Promise<void> {
  await setPublished(db, key, false);
}

/** Своя публикация или null. */
export function getMyShare(db: Db, key: ShareKey): Promise<SharedCard | null> {
  return getSharedByKey(db, key);
}

/** Публикация по токену из адреса или null. */
export async function loadShared(db: Db, token: string): Promise<SharedCard | null> {
  if (!isShareToken(token)) return null;
  return getSharedByToken(db, token);
}
