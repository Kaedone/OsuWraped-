import { NextResponse, connection, type NextRequest } from "next/server";
import { requireEnv } from "@/lib/env";
import { STATE_COOKIE, exchangeCode } from "@/lib/auth/osu-oauth";
import { SESSION_COOKIE, startSession } from "@/lib/auth/session";
import {
  USERNAME_COOKIE,
  authDeps,
  sessionCookieOptions,
  usernameCookieValue,
} from "@/lib/auth/server";
import { createOsuClient } from "@/lib/osu/client";
import { OsuApiError } from "@/lib/osu/errors";
import { RETURN_LOCALE_COOKIE, isLocale, withLocale } from "@/i18n/locales";

/**
 * Возврат с osu.ppy.sh: проверяем state, меняем code на токены, узнаём id игрока (GET /me),
 * создаём сессию (токены зашифрованы в БД, в cookie подписанный id) и ведём к итогам (/year).
 * Коды ошибок для главной: app/_lib/auth-notice.ts.
 */
export async function GET(request: NextRequest) {
  await connection(); // только во время запроса, не при сборке
  const { appUrl, osuClientId, osuClientSecret } = requireEnv([
    "appUrl",
    "osuClientId",
    "osuClientSecret",
  ]);
  const params = request.nextUrl.searchParams;
  const expectedState = request.cookies.get(STATE_COOKIE)?.value;
  const returnLocale = request.cookies.get(RETURN_LOCALE_COOKIE)?.value;

  const done = (status: string) => {
    // Успешный вход сразу ведёт к итогам, ошибки на главную с кодом.
    const target = status === "ok" ? "/year" : `/?auth=${status}`;
    const urlLocale = isLocale(returnLocale) ? returnLocale : null;
    const res = NextResponse.redirect(new URL(withLocale(target, urlLocale), appUrl));
    res.cookies.delete({ name: STATE_COOKIE, path: "/api/auth" });
    res.cookies.delete({ name: RETURN_LOCALE_COOKIE, path: "/api/auth" });
    return res;
  };

  if (params.get("error")) return done("cancelled");
  const code = params.get("code");
  if (!code || !expectedState || params.get("state") !== expectedState) return done("invalid");

  try {
    const tokens = await exchangeCode({
      clientId: osuClientId,
      clientSecret: osuClientSecret,
      appUrl,
      code,
    });
    const client = createOsuClient({ getToken: async () => tokens.access_token });
    const me = await client.get<{ id: number; username: string }>("/me");
    const { cookieValue } = await startSession(authDeps(), me.id, tokens);

    const res = done("ok");
    res.cookies.set(SESSION_COOKIE, cookieValue, sessionCookieOptions(appUrl));
    res.cookies.set(
      USERNAME_COOKIE,
      usernameCookieValue(me.id, me.username),
      sessionCookieOptions(appUrl),
    );
    return res;
  } catch (err) {
    console.error("[auth/callback]", err);
    // 4xx на обмене кода: code протух или подменён. Остальное: osu! или база недоступны.
    if (err instanceof OsuApiError && err.status >= 400 && err.status < 500 && err.status !== 429) {
      return done("invalid");
    }
    return done("unavailable");
  }
}
