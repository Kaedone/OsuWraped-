import { cookies } from "next/headers";
import { getDb } from "@/lib/db/client";
import { requireEnv } from "@/lib/env";
import type { OsuClient } from "@/lib/osu/client";
import { deriveKeys } from "./crypto";
import {
  SESSION_COOKIE,
  SESSION_TTL_MS,
  loadSession,
  userClient,
  type AuthDeps,
  type Session,
} from "./session";

/**
 * Обёртки для роутов и серверных компонентов: зависимости из env, сессия из cookies().
 * Только сервер. Код страниц берёт игрока через getCurrentSession / getCurrentUserClient.
 */

let cachedDeps: AuthDeps | null = null;

export function authDeps(): AuthDeps {
  if (cachedDeps) return cachedDeps;
  const { osuClientId, osuClientSecret, sessionSecret } = requireEnv([
    "osuClientId",
    "osuClientSecret",
    "sessionSecret",
  ]);
  cachedDeps = {
    db: getDb(),
    keys: deriveKeys(sessionSecret),
    clientId: osuClientId,
    clientSecret: osuClientSecret,
  };
  return cachedDeps;
}

/** Параметры cookie сессии: httpOnly, Secure на https, SameSite=Lax, 30 дней. */
export function sessionCookieOptions(appUrl: string) {
  return {
    httpOnly: true,
    secure: appUrl.startsWith("https://"),
    sameSite: "lax" as const,
    path: "/",
    maxAge: Math.floor(SESSION_TTL_MS / 1000),
  };
}

/** Текущая сессия игрока или null. Читает cookie, поэтому только во время запроса. */
export async function getCurrentSession(): Promise<Session | null> {
  const value = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!value) return null;
  return loadSession(authDeps(), value);
}

/**
 * Клиент osu! API от имени вошедшего игрока или null, если входа нет.
 * Ошибка SessionExpiredError из запросов значит «войти заново» (/?auth=expired).
 */
export async function getCurrentUserClient(): Promise<{
  session: Session;
  client: OsuClient;
} | null> {
  const session = await getCurrentSession();
  if (!session) return null;
  return { session, client: userClient(authDeps(), session) };
}

/** Запрос пришёл с нашего сайта (защита POST-роутов от CSRF вдобавок к SameSite=Lax). */
export function isSameOrigin(request: Request, appUrl: string): boolean {
  const origin = request.headers.get("origin");
  if (!origin) return true; // старые браузеры и прямые запросы без Origin: cookie Lax уже не уйдёт
  return origin === new URL(appUrl).origin;
}
