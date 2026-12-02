import { NextResponse, connection } from "next/server";
import { missingEnv, requireEnv } from "@/lib/env";
import { STATE_COOKIE, buildAuthorizeUrl, createState } from "@/lib/auth/osu-oauth";
import { LOCALE_PARAM, RETURN_LOCALE_COOKIE, isLocale, withLocale } from "@/i18n/locales";

/** «Войти через osu!»: кладём state в cookie и отправляем игрока на osu.ppy.sh. */
export async function GET(request: Request) {
  await connection(); // только во время запроса, не при сборке
  // ?lang с главной: после возврата с osu! откроем итоги на том же языке.
  const lang = new URL(request.url).searchParams.get(LOCALE_PARAM);
  const urlLocale = isLocale(lang) ? lang : null;
  // На превью-деплоях Vercel ключей osu! нет (и callback osu! туда не ведёт): вместо 500
  // возвращаем на главную с понятной ошибкой «вход сейчас недоступен».
  if (missingEnv(["appUrl", "osuClientId"]).length > 0) {
    console.error("[auth/login] не заданы", missingEnv(["appUrl", "osuClientId"]).join(", "));
    return NextResponse.redirect(new URL(withLocale("/?auth=unavailable", urlLocale), request.url));
  }
  const { appUrl, osuClientId } = requireEnv(["appUrl", "osuClientId"]);
  const state = createState();
  const res = NextResponse.redirect(buildAuthorizeUrl({ clientId: osuClientId, appUrl, state }));
  res.cookies.set(STATE_COOKIE, state, {
    httpOnly: true,
    secure: appUrl.startsWith("https://"),
    sameSite: "lax",
    path: "/api/auth",
    maxAge: 600,
  });
  if (urlLocale) {
    res.cookies.set(RETURN_LOCALE_COOKIE, urlLocale, {
      httpOnly: true,
      secure: appUrl.startsWith("https://"),
      sameSite: "lax",
      path: "/api/auth",
      maxAge: 600,
    });
  }
  return res;
}
