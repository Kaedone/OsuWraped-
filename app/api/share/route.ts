import { NextResponse, connection, type NextRequest } from "next/server";
import { isLocale, withLocale } from "@/i18n";
import { getRequestLocale } from "@/i18n/server";
import { getCurrentSession, isSameOrigin } from "@/lib/auth/server";
import { getDb } from "@/lib/db/client";
import { requireEnv } from "@/lib/env";
import { getMyShare, sharePath, shareMyYear, unshareMyYear, type SharedCard } from "@/lib/share";
import { WRAPPED_YEAR, parseRuleset } from "@/lib/wrapped/config";

/**
 * Публичная ссылка на свою карточку итога.
 * - GET    /api/share?ruleset=osu  → { shared, url }
 * - POST   /api/share?ruleset=osu  → включить (или обновить снимок), { shared: true, url }
 * - DELETE /api/share?ruleset=osu  → выключить, { shared: false, url: null }
 * Только свой итог (по сессии), POST и DELETE только с нашего сайта. 401 без входа,
 * 409, если итог ещё не собран (сначала открыть /year).
 */

const NO_STORE = { "Cache-Control": "no-store" };

function json(body: unknown, status = 200) {
  return NextResponse.json(body, { status, headers: NO_STORE });
}

function view(appUrl: string, share: SharedCard | null) {
  return share
    ? {
        shared: true,
        url: `${appUrl}${withLocale(sharePath(share.token), isLocale(share.locale) ? share.locale : null)}`,
        publishedAt: share.publishedAt,
      }
    : { shared: false, url: null, publishedAt: null };
}

async function context(request: NextRequest) {
  await connection();
  const { appUrl } = requireEnv(["appUrl"]);
  const session = await getCurrentSession();
  const ruleset = parseRuleset(request.nextUrl.searchParams.get("ruleset"));
  const key = session ? { userId: session.userId, ruleset, year: WRAPPED_YEAR } : null;
  return { appUrl, key };
}

export async function GET(request: NextRequest) {
  const { appUrl, key } = await context(request);
  if (!key) return json({ error: "unauthorized" }, 401);
  return json(view(appUrl, await getMyShare(getDb(), key)));
}

export async function POST(request: NextRequest) {
  const { appUrl, key } = await context(request);
  if (!isSameOrigin(request, appUrl)) return json({ error: "forbidden" }, 403);
  if (!key) return json({ error: "unauthorized" }, 401);
  const asked = request.nextUrl.searchParams.get("locale");
  const locale = isLocale(asked) ? asked : await getRequestLocale();
  const share = await shareMyYear(getDb(), key, { locale });
  if (!share) return json({ error: "not_ready" }, 409);
  return json(view(appUrl, share));
}

export async function DELETE(request: NextRequest) {
  const { appUrl, key } = await context(request);
  if (!isSameOrigin(request, appUrl)) return json({ error: "forbidden" }, 403);
  if (!key) return json({ error: "unauthorized" }, 401);
  await unshareMyYear(getDb(), key);
  return json(view(appUrl, null));
}
