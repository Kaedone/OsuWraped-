import { NextResponse, connection, type NextRequest } from "next/server";
import { requireEnv } from "@/lib/env";
import { SESSION_COOKIE, loadSession } from "@/lib/auth/session";
import { USERNAME_COOKIE, authDeps, isSameOrigin } from "@/lib/auth/server";
import { signOut } from "@/lib/auth/sign-out";

/** «Выйти»: POST из формы. Отзывает токен osu!, удаляет сессию и cookie, ведёт на главную. */
export async function POST(request: NextRequest) {
  await connection();
  const { appUrl } = requireEnv(["appUrl"]);
  if (!isSameOrigin(request, appUrl)) return new NextResponse("Forbidden", { status: 403 });

  const deps = authDeps();
  const session = await loadSession(deps, request.cookies.get(SESSION_COOKIE)?.value);
  if (session) await signOut(deps, session);

  const res = NextResponse.redirect(new URL("/", appUrl), 303);
  res.cookies.delete({ name: SESSION_COOKIE, path: "/" });
  res.cookies.delete({ name: USERNAME_COOKIE, path: "/" });
  return res;
}
