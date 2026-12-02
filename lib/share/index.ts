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
import { SHARE_CONSENT_VERSION } from "@/i18n/legal";
import type { Ruleset } from "@/types/osu-api";
import { cardSnapshot } from "./card-snapshot";

export { cardSnapshot } from "./card-snapshot";
export type { SharedCard } from "@/lib/db/published";

/**
 * Ссылка «А какой год был у тебя?» (T9): игрок сам публикует итоговую карточку и получает
 * /s/<токен>. Токен случайный (128 бит), по нему нельзя узнать игрока или перебрать ссылки.
 * Выключение стирает публикацию, «удалить мои данные» тоже (таблица published в lib/db/erase).
 *
 * Показ данных любому по ссылке по 152-ФЗ это распространение: нужно отдельное согласие
 * (ст. 10.1). Перед включением игрок видит текст согласия (getShareConsent в i18n/legal.ts)
 * и жмёт «Согласен, опубликовать»; дату и редакцию текста храним в published.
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

/** Нужно ли показать игроку текст согласия перед публикацией. */
export function needsConsent(share: SharedCard | null): boolean {
  return share?.consentVersion !== SHARE_CONSENT_VERSION;
}

export type ShareResult =
  | { kind: "ok"; share: SharedCard }
  /** Итог ещё не собран: сначала открыть /year. */
  | { kind: "not_ready" }
  /** Нет согласия на текущую редакцию текста: показать его и прислать consent. */
  | { kind: "consent_required" };

/**
 * Публикует карточку своего итога. Берёт итог из кэша (его собирает /year).
 * consent: игрок только что нажал «Согласен, опубликовать» под текущей редакцией текста.
 * Без него можно только обновить снимок уже включённой ссылки, на которую согласие есть.
 */
export async function shareMyYear(
  db: Db,
  key: ShareKey,
  opts: { locale: string; consent?: boolean; now?: Date; token?: string },
): Promise<ShareResult> {
  const now = opts.now ?? new Date();
  if (!opts.consent && needsConsent(await getSharedByKey(db, key))) {
    return { kind: "consent_required" };
  }
  const data = await getCachedWrapped(db, { ...key, calcVersion: CALC_VERSION, now });
  if (!data) return { kind: "not_ready" };
  await publishCard(
    db,
    key,
    {
      token: opts.token ?? newShareToken(),
      card: cardSnapshot(data),
      locale: opts.locale,
      consent: opts.consent ? { at: now, version: SHARE_CONSENT_VERSION } : undefined,
    },
    now,
  );
  const share = await getSharedByKey(db, key);
  return share ? { kind: "ok", share } : { kind: "consent_required" };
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
