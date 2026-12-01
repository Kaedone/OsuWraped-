import { NextResponse, connection, type NextRequest } from "next/server";
import { requireEnv } from "@/lib/env";
import { SESSION_COOKIE, loadSession } from "@/lib/auth/session";
import { USERNAME_COOKIE, authDeps, isSameOrigin } from "@/lib/auth/server";
import { signOut } from "@/lib/auth/sign-out";
import { LOCALE_PARAM, isLocale, withLocale } from "@/i18n/locales";

/**
 * «Удалить мои данные»: POST из формы. Отзывает токен osu!, стирает всё про игрока
 * (lib/db/erase.ts: сессии, кэш, снимки, метрики, публикации) и ведёт на /?deleted=1.
 * Без входа: /?auth=expired, удалять можно только свои данные.
 */
export async function POST(request: NextRequest) {
  await connection();
  const { appUrl } = requireEnv(["appUrl"]);
  if (!isSameOrigin(request, appUrl)) return new NextResponse("Forbidden", { status: 403 });
  const lang = request.nextUrl.searchParams.get(LOCALE_PARAM); // ?lang из адреса главной
  const urlLocale = isLocale(lang) ? lang : null;

  const deps = authDeps();
  const session = await loadSession(deps, request.cookies.get(SESSION_COOKIE)?.value);
  if (!session)
    return NextResponse.redirect(new URL(withLocale("/?auth=expired", urlLocale), appUrl), 303);

  await signOut(deps, session, { eraseData: true });
  const res = NextResponse.redirect(new URL(withLocale("/?deleted=1", urlLocale), appUrl), 303);
  res.cookies.delete({ name: SESSION_COOKIE, path: "/" });
  res.cookies.delete({ name: USERNAME_COOKIE, path: "/" });
  return res;
}
