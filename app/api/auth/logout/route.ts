import { NextResponse, connection, type NextRequest } from "next/server";
import { requireEnv } from "@/lib/env";
import { SESSION_COOKIE, loadSession } from "@/lib/auth/session";
import { USERNAME_COOKIE, authDeps, isSameOrigin } from "@/lib/auth/server";
import { signOut } from "@/lib/auth/sign-out";

/**
 * «Выйти»: POST из формы. Удаляет сессию, по возможности отзывает токен osu!, чистит cookie
 * и ведёт на главную. Если база не ответила, cookie всё равно чистим: игрок просил выйти,
 * а запись сессии без cookie никому не доступна и сама истечёт (30 дней).
 */
export async function POST(request: NextRequest) {
  await connection();
  const { appUrl } = requireEnv(["appUrl"]);
  if (!isSameOrigin(request, appUrl)) return new NextResponse("Forbidden", { status: 403 });

  try {
    const deps = authDeps();
    const session = await loadSession(deps, request.cookies.get(SESSION_COOKIE)?.value);
    if (session) await signOut(deps, session);
  } catch (err) {
    console.error("[auth/logout] session cleanup failed", err);
  }

  const res = NextResponse.redirect(new URL("/", appUrl), 303);
  res.cookies.delete({ name: SESSION_COOKIE, path: "/" });
  res.cookies.delete({ name: USERNAME_COOKIE, path: "/" });
  return res;
}
