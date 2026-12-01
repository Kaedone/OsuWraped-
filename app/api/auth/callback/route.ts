import { NextResponse, connection, type NextRequest } from "next/server";
import { requireEnv } from "@/lib/env";
import { STATE_COOKIE, exchangeCode, fetchMe } from "@/lib/auth/osu-oauth";

/**
 * Заглушка callback (T1). Проверяет state, меняет code на токен и спрашивает GET /me,
 * чтобы убедиться, что OAuth-приложение настроено верно. Токен никуда не сохраняется.
 * TODO(T8): сессия в БД, зашифрованные токены, подписанный cookie, редирект на итоги.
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
    const token = await exchangeCode({
      clientId: osuClientId,
      clientSecret: osuClientSecret,
      appUrl,
      code,
    });
    const me = await fetchMe(token.access_token);
    const res = done("ok");
    // Только для проверки входа на заглушке: имя игрока на 1 минуту, без токенов.
    res.cookies.set("osu_stub_user", me.username, { maxAge: 60, sameSite: "lax", path: "/" });
    return res;
  } catch (err) {
    console.error("[auth/callback]", err);
    return done("error");
  }
}
