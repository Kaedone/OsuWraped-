import { connection } from "next/server";
import { renderCard } from "@/components/card/render";
import { getRequestLocale } from "@/i18n/server";
import { getCurrentSession } from "@/lib/auth/server";
import { getCachedWrapped } from "@/lib/db/cache";
import { getDb } from "@/lib/db/client";
import { CALC_VERSION } from "@/lib/stats";
import { allMocks } from "@/mocks/wrapped";
import type { WrappedData } from "@/types";
import { mocksAllowed, parseCardQuery } from "./query";

/**
 * GET /api/card?format=story|og&locale=ru|en&ruleset=osu&year=2026
 * PNG-карточка итога вошедшего игрока: из кэша итогов, чужих карточек нет.
 * Вне продакшена можно `&mock=mockTopPlayer` — карточка по моку, без входа.
 */
export async function GET(request: Request) {
  await connection();
  const q = parseCardQuery(new URL(request.url).searchParams);

  let data: WrappedData | null;
  if (q.mock && mocksAllowed()) {
    data = allMocks[q.mock];
  } else {
    const session = await getCurrentSession();
    if (!session) return new Response("Нужно войти через osu!", { status: 401 });
    data = await getCachedWrapped(getDb(), {
      userId: session.userId,
      ruleset: q.ruleset,
      year: q.year,
      calcVersion: CALC_VERSION,
    });
    if (!data) return new Response("Итог ещё не собран", { status: 404 });
  }

  const locale = q.locale ?? (await getRequestLocale());
  try {
    return await renderCard({
      data,
      locale,
      format: q.format,
      site: new URL(request.url).host,
      headers: {
        "Cache-Control": "private, no-store",
        "Content-Disposition": `inline; filename="reverse-arrow-${data.year}-${q.format}.png"`,
      },
    });
  } catch (e) {
    console.error("card render failed", e);
    return new Response("Не получилось нарисовать карточку", { status: 500 });
  }
}
