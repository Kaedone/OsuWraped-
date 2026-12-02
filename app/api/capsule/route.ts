import { NextResponse, connection, type NextRequest } from "next/server";
import { getDictionary, isLocale, type Locale } from "@/i18n";
import { getCapsuleConsent } from "@/i18n/legal";
import { getRequestLocale } from "@/i18n/server";
import { getCurrentUser, isSameOrigin } from "@/lib/auth/server";
import { discardMyCapsule, sealMyCapsule, viewMyCapsule } from "@/lib/capsule";
import { getDb } from "@/lib/db/client";
import { legalEnv, requireEnv } from "@/lib/env";
import { WRAPPED_YEAR, parseRuleset } from "@/lib/wrapped/config";

/**
 * Капсула времени «Цели на 2027» (только свои, по сессии).
 * - GET    /api/capsule?ruleset=osu&locale=ru → { sealed, sealedAt, opensAt, open, goals, consent }
 *          goals только после даты вскрытия (итоги 2027), раньше null. consent (текст согласия)
 *          приходит, пока капсула не запечатана.
 * - POST   /api/capsule?ruleset=osu&locale=ru&consent=1, тело { goals: string[] } → запечатать.
 *          400 invalid (не 1–3 цели по 1–80 знаков) или consent_required, 409 already_sealed.
 * - DELETE /api/capsule?ruleset=osu → достать бутылку и удалить насовсем (отзыв согласия).
 * POST и DELETE только с нашего сайта. 401 без входа.
 */

const NO_STORE = { "Cache-Control": "no-store" };

function json(body: unknown, status = 200) {
  return NextResponse.json(body, { status, headers: NO_STORE });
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

function consentText(appUrl: string, locale: Locale, username: string) {
  const env = legalEnv();
  const notSet = getDictionary(locale).legal.notSet;
  return getCapsuleConsent(locale, {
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
  const view = await viewMyCapsule(getDb(), key);
  const consent = view.sealed
    ? null
    : consentText(appUrl, await requestLocale(request), user.username ?? `#${user.userId}`);
  return json({ ...view, consent });
}

export async function POST(request: NextRequest) {
  const { appUrl, key } = await context(request);
  if (!isSameOrigin(request, appUrl)) return json({ error: "forbidden" }, 403);
  if (!key) return json({ error: "unauthorized" }, 401);
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return json({ error: "invalid" }, 400);
  }
  const goals = (body as { goals?: unknown } | null)?.goals;
  const result = await sealMyCapsule(getDb(), key, {
    goals,
    locale: await requestLocale(request),
    consent: request.nextUrl.searchParams.get("consent") === "1",
  });
  if (result.kind === "consent_required") return json({ error: "consent_required" }, 400);
  if (result.kind === "invalid") return json({ error: "invalid" }, 400);
  if (result.kind === "already_sealed") return json({ error: "already_sealed" }, 409);
  const view = await viewMyCapsule(getDb(), key);
  return json({ ...view, consent: null });
}

export async function DELETE(request: NextRequest) {
  const { appUrl, key } = await context(request);
  if (!isSameOrigin(request, appUrl)) return json({ error: "forbidden" }, 403);
  if (!key) return json({ error: "unauthorized" }, 401);
  await discardMyCapsule(getDb(), key);
  const view = await viewMyCapsule(getDb(), key);
  return json({ ...view, consent: null });
}
