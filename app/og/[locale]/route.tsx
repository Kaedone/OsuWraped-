import { ImageResponse } from "next/og";
import { SiteCard } from "@/components/card/SiteCard";
import { cardFonts } from "@/components/card/render";
import { CARD_SIZES } from "@/components/card/theme";
import { LOCALES, isLocale } from "@/i18n";

/**
 * Картинка превью ссылки на сайт (Open Graph / Twitter, issue #35) на языке ссылки:
 * /og/ru и /og/en. Ссылку выбирает shareMetadata() в app/_lib/metadata.ts по ?lang.
 * Собирается при сборке, данных игрока нет.
 */
export function generateStaticParams() {
  return LOCALES.map((locale) => ({ locale }));
}

export async function GET(_request: Request, { params }: RouteContext<"/og/[locale]">) {
  const { locale } = await params;
  if (!isLocale(locale)) return new Response("Not found", { status: 404 });
  return new ImageResponse(<SiteCard locale={locale} />, {
    ...CARD_SIZES.og,
    fonts: await cardFonts,
    headers: { "Cache-Control": "public, max-age=86400, s-maxage=604800" },
  });
}
