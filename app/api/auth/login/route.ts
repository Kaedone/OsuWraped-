import { NextResponse, connection } from "next/server";
import { requireEnv } from "@/lib/env";
import { STATE_COOKIE, buildAuthorizeUrl, createState } from "@/lib/auth/osu-oauth";

/** «Войти через osu!»: кладём state в cookie и отправляем игрока на osu.ppy.sh. */
export async function GET() {
  await connection(); // только во время запроса, не при сборке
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
  return res;
}
