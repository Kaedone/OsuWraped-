import type { Db } from "@/lib/db/client";
import {
  createSession as insertSession,
  deleteSession,
  getSession as findSession,
  touchSession,
  updateSessionTokens,
  type SessionRecord,
} from "@/lib/db/sessions";
import { createOsuClient, type OsuClient } from "@/lib/osu/client";
import type { Limiter } from "@/lib/osu/limiter";
import {
  decrypt,
  encrypt,
  newSessionId,
  signValue,
  verifySigned,
  type SessionKeys,
} from "./crypto";
import { refreshTokens, type OsuTokenResponse } from "./osu-oauth";

/**
 * Сессии входа через osu!: в cookie только подписанный id, токены лежат в БД зашифрованными.
 * Все функции принимают зависимости явно (db, ключи, ключи OAuth), чтобы их можно было тестировать
 * на pg-mem. Обёртки для роутов с env и cookies() лежат в lib/auth/server.ts.
 */

export const SESSION_COOKIE = "ra_session";
export const SESSION_TTL_MS = 30 * 24 * 60 * 60 * 1000; // 30 дней
/** Обновляем access token заранее, если до истечения меньше этого. */
const REFRESH_MARGIN_MS = 60 * 1000;

export interface AuthDeps {
  db: Db;
  keys: SessionKeys;
  clientId: string;
  clientSecret: string;
  fetchImpl?: typeof fetch;
  limiter?: Limiter;
  now?: () => Date;
}

/** Сессия истекла или refresh token больше не работает: нужно войти заново (/?auth=expired). */
export class SessionExpiredError extends Error {
  constructor(message = "osu! session expired") {
    super(message);
    this.name = "SessionExpiredError";
  }
}

export interface Session {
  id: string;
  userId: number;
  record: SessionRecord;
}

const nowOf = (deps: AuthDeps) => (deps.now ?? (() => new Date()))();

/** Создаёт сессию после входа. Возвращает значение для cookie SESSION_COOKIE. */
export async function startSession(
  deps: AuthDeps,
  userId: number,
  tokens: OsuTokenResponse,
): Promise<{ cookieValue: string; session: Session }> {
  const now = nowOf(deps);
  const record: SessionRecord = {
    id: newSessionId(),
    userId,
    accessTokenEnc: encrypt(tokens.access_token, deps.keys.enc),
    refreshTokenEnc: encrypt(tokens.refresh_token, deps.keys.enc),
    accessExpiresAt: new Date(now.getTime() + tokens.expires_in * 1000),
    expiresAt: new Date(now.getTime() + SESSION_TTL_MS),
  };
  await insertSession(deps.db, record);
  return {
    cookieValue: signValue(record.id, deps.keys.sign),
    session: { id: record.id, userId, record },
  };
}

/** Сессия по значению cookie или null (нет, подделана, истекла). */
export async function loadSession(
  deps: AuthDeps,
  cookieValue: string | undefined,
): Promise<Session | null> {
  const id = verifySigned(cookieValue, deps.keys.sign);
  if (!id) return null;
  const record = await findSession(deps.db, id, nowOf(deps));
  if (!record) return null;
  await touchSession(deps.db, id, nowOf(deps));
  return { id, userId: record.userId, record };
}

/** Расшифрованный access token игрока. При необходимости делает refresh и сохраняет новые токены. */
export async function accessToken(
  deps: AuthDeps,
  session: Session,
  opts: { force?: boolean } = {},
): Promise<string> {
  const now = nowOf(deps);
  const fresh = session.record.accessExpiresAt.getTime() - REFRESH_MARGIN_MS > now.getTime();
  if (fresh && !opts.force) return decrypt(session.record.accessTokenEnc, deps.keys.enc);

  let tokens: OsuTokenResponse;
  try {
    tokens = await refreshTokens({
      clientId: deps.clientId,
      clientSecret: deps.clientSecret,
      refreshToken: decrypt(session.record.refreshTokenEnc, deps.keys.enc),
      fetchImpl: deps.fetchImpl,
    });
  } catch (err) {
    // 400/401 от /oauth/token: refresh token отозван или истёк. Сессия больше не нужна.
    const status = (err as { status?: number }).status ?? 0;
    if (status >= 400 && status < 500) {
      await deleteSession(deps.db, session.id);
      throw new SessionExpiredError();
    }
    throw err; // osu! недоступен: сессию не трогаем
  }

  const update = {
    accessTokenEnc: encrypt(tokens.access_token, deps.keys.enc),
    refreshTokenEnc: encrypt(tokens.refresh_token, deps.keys.enc),
    accessExpiresAt: new Date(now.getTime() + tokens.expires_in * 1000),
  };
  await updateSessionTokens(deps.db, session.id, update);
  session.record = { ...session.record, ...update };
  return tokens.access_token;
}

/** Клиент osu! API от имени игрока: сам обновляет токен заранее и один раз на 401. */
export function userClient(deps: AuthDeps, session: Session): OsuClient {
  return createOsuClient({
    getToken: () => accessToken(deps, session),
    onUnauthorized: () => accessToken(deps, session, { force: true }),
    fetchImpl: deps.fetchImpl,
    limiter: deps.limiter,
  });
}

/** Выход: удаляет сессию из БД. Токен на стороне osu! отзывает вызывающий (revokeToken). */
export async function endSession(deps: AuthDeps, session: Session): Promise<void> {
  await deleteSession(deps.db, session.id);
}
