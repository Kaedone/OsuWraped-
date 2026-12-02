import { NextResponse, connection, type NextRequest } from "next/server";
import { requireEnv } from "@/lib/env";
import { SESSION_COOKIE, loadSession } from "@/lib/auth/session";
import { USERNAME_COOKIE, authDeps, isSameOrigin } from "@/lib/auth/server";
import { signOut } from "@/lib/auth/sign-out";
import { LOCALE_PARAM, isLocale, withLocale } from "@/i18n/locales";

/**
 * «Удалить мои данные»: POST из формы. Стирает всё про игрока одной транзакцией
 * (lib/db/erase.ts), потом по возможности отзывает токен osu! и ведёт на /?deleted=1.
 * Без входа: /?auth=expired, удалять можно только свои данные.
 * Сбой базы: ничего не удалено, cookie не трогаем, ведём на /?deleted=failed с объяснением.
 */
export async function POST(request: NextRequest) {
  await connection();
  const { appUrl } = requireEnv(["appUrl"]);
  if (!isSameOrigin(request, appUrl)) return new NextResponse("Forbidden", { status: 403 });
  const lang = request.nextUrl.searchParams.get(LOCALE_PARAM); // ?lang из адреса главной
  const urlLocale = isLocale(lang) ? lang : null;
  const to = (path: string) =>
    NextResponse.redirect(new URL(withLocale(path, urlLocale), appUrl), 303);

  try {
    const deps = authDeps();
    const session = await loadSession(deps, request.cookies.get(SESSION_COOKIE)?.value);
    if (!session) return to("/?auth=expired");
    await signOut(deps, session, { eraseData: true });
  } catch (err) {
    console.error("[auth/delete] erase failed, nothing deleted", err);
    return to("/?deleted=failed");
  }

  const res = to("/?deleted=1");
  res.cookies.delete({ name: SESSION_COOKIE, path: "/" });
  res.cookies.delete({ name: USERNAME_COOKIE, path: "/" });
  return res;
}
