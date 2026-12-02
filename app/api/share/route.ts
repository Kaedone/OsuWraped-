import { NextResponse, connection, type NextRequest } from "next/server";
import { getDictionary, isLocale, withLocale, type Locale } from "@/i18n";
import { getShareConsent } from "@/i18n/legal";
import { getRequestLocale } from "@/i18n/server";
import { getCurrentUser, isSameOrigin } from "@/lib/auth/server";
import { getDb } from "@/lib/db/client";
import { legalEnv, requireEnv } from "@/lib/env";
import {
  getMyShare,
  needsConsent,
  sharePath,
  shareMyYear,
  unshareMyYear,
  type SharedCard,
} from "@/lib/share";
import { WRAPPED_YEAR, parseRuleset } from "@/lib/wrapped/config";

/**
 * Публичная ссылка на свою карточку итога.
 * - GET    /api/share?ruleset=osu&locale=ru → { shared, url, publishedAt, consentRequired, consent }
 * - POST   /api/share?ruleset=osu&locale=ru&consent=1 → включить (или обновить снимок)
 * - DELETE /api/share?ruleset=osu → выключить, { shared: false, url: null }
 * Только свой итог (по сессии), POST и DELETE только с нашего сайта. 401 без входа,
 * 409 not_ready, если итог ещё не собран (сначала открыть /year).
 *
 * Согласие (152-ФЗ ст. 10.1): если consentRequired, перед включением покажи consent (заголовок,
 * абзацы и список, кнопки accept и cancel) отдельным окном и после accept пришли POST с consent=1.
 * POST без consent=1 включает ссылку, только если согласие на текущую редакцию уже есть,
 * иначе 400 consent_required. Выключение стирает и согласие: при новом включении спросим снова.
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
  const user = await getCurrentUser();
  const ruleset = parseRuleset(request.nextUrl.searchParams.get("ruleset"));
  const key = user ? { userId: user.userId, ruleset, year: WRAPPED_YEAR } : null;
  return { appUrl, user, key };
}

async function requestLocale(request: NextRequest): Promise<Locale> {
  const asked = request.nextUrl.searchParams.get("locale");
  return isLocale(asked) ? asked : getRequestLocale();
}

/** Текст согласия с данными оператора (из окружения) и ником игрока. */
function consentText(appUrl: string, locale: Locale, username: string) {
  const env = legalEnv();
  const notSet = getDictionary(locale).legal.notSet;
  return getShareConsent(locale, {
    name: env.operatorName ?? notSet,
    email: env.contactEmail ?? notSet,
    site: new URL(appUrl).host,
    db: env.dbLocation ?? "Neon Inc.",
    username,
    year: WRAPPED_YEAR,
  });
}

export async function GET(request: NextRequest) {
  const { appUrl, user, key } = await context(request);
  if (!user || !key) return json({ error: "unauthorized" }, 401);
  const share = await getMyShare(getDb(), key);
  const consentRequired = needsConsent(share);
  const consent = consentRequired
    ? consentText(appUrl, await requestLocale(request), user.username ?? `#${user.userId}`)
    : null;
  return json({ ...view(appUrl, share), consentRequired, consent });
}

export async function POST(request: NextRequest) {
  const { appUrl, key } = await context(request);
  if (!isSameOrigin(request, appUrl)) return json({ error: "forbidden" }, 403);
  if (!key) return json({ error: "unauthorized" }, 401);
  const locale = await requestLocale(request);
  const consent = request.nextUrl.searchParams.get("consent") === "1";
  const result = await shareMyYear(getDb(), key, { locale, consent });
  if (result.kind === "consent_required") return json({ error: "consent_required" }, 400);
  if (result.kind === "not_ready") return json({ error: "not_ready" }, 409);
  return json({ ...view(appUrl, result.share), consentRequired: false, consent: null });
}

export async function DELETE(request: NextRequest) {
  const { appUrl, key } = await context(request);
  if (!isSameOrigin(request, appUrl)) return json({ error: "forbidden" }, 403);
  if (!key) return json({ error: "unauthorized" }, 401);
  await unshareMyYear(getDb(), key);
  return json(view(appUrl, null));
}
