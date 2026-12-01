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

/**
 * Возврат с osu.ppy.sh: проверяем state, меняем code на токены, узнаём id игрока (GET /me),
 * создаём сессию (токены зашифрованы в БД, в cookie подписанный id) и ведём на главную.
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

  const done = (status: string) => {
    const res = NextResponse.redirect(new URL(`/?auth=${status}`, appUrl));
    res.cookies.delete({ name: STATE_COOKIE, path: "/api/auth" });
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
    // Старый привет главной (живёт минуту). Уберём, когда главная перейдёт на getCurrentUser().
    res.cookies.set("osu_stub_user", me.username, { maxAge: 60, sameSite: "lax", path: "/" });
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
