import { connection } from "next/server";
import { isCardFormat } from "@/components/card/theme";
import { renderCard } from "@/components/card/render";
import { isLocale } from "@/i18n";
import { getDb } from "@/lib/db/client";
import { loadShared } from "@/lib/share";

/**
 * GET /s/<токен>/card?format=story|og&locale=ru|en: PNG опубликованной карточки.
 * og (1200×630) идёт в превью ссылки, story (1080×1920) показывается на странице.
 * Выключенная или несуществующая ссылка: 404.
 */
export async function GET(request: Request, ctx: RouteContext<"/s/[token]/card">) {
  await connection();
  const { token } = await ctx.params;
  const shared = await loadShared(getDb(), token);
  if (!shared) return new Response("Not found", { status: 404 });

  const params = new URL(request.url).searchParams;
  const format = params.get("format");
  const locale = params.get("locale");
  try {
    return await renderCard({
      data: shared.card,
      locale: isLocale(locale) ? locale : isLocale(shared.locale) ? shared.locale : "en",
      format: isCardFormat(format) ? format : "og",
      site: new URL(request.url).host,
      headers: {
        // Публичная картинка: кэшируем ненадолго, чтобы выключенная ссылка быстро пропадала.
        "Cache-Control": "public, max-age=300",
        "X-Robots-Tag": "noindex",
      },
    });
  } catch (e) {
    console.error("[s/card] render failed", e);
    return new Response("Render failed", { status: 500 });
  }
}
