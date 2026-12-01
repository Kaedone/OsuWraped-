/** Рендер карточки в PNG через next/og. Только для сервера. */

import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";
import type { Locale } from "@/i18n";
import type { WrappedData } from "@/types";
import { fetchImageAsDataUrl, type ImageFetcher } from "./images";
import { ShareCard } from "./ShareCard";
import { CARD_SIZES, CARD_THEME, type CardFormat } from "./theme";

// Inter, подмножество латиница + кириллица (~95 КБ на начертание). Лицензия OFL: fonts/OFL.txt.
const fonts = Promise.all([
  readFile(join(process.cwd(), "components/card/fonts/Inter-400.ttf")),
  readFile(join(process.cwd(), "components/card/fonts/Inter-800.ttf")),
]).then(([regular, bold]) => [
  { name: CARD_THEME.font, data: regular, weight: 400 as const, style: "normal" as const },
  { name: CARD_THEME.font, data: bold, weight: 800 as const, style: "normal" as const },
]);

export interface RenderCardOptions {
  data: WrappedData;
  locale: Locale;
  format: CardFormat;
  site: string;
  fetchImage?: ImageFetcher;
  headers?: Record<string, string>;
}

export async function renderCard({
  data,
  locale,
  format,
  site,
  fetchImage = fetchImageAsDataUrl,
  headers,
}: RenderCardOptions): Promise<ImageResponse> {
  const coverUrl = data.topPlays?.best.map.coverUrl ?? data.user.coverUrl;
  const [avatar, cover, fontList] = await Promise.all([
    fetchImage(data.user.avatarUrl),
    fetchImage(coverUrl),
    fonts,
  ]);
  return new ImageResponse(
    <ShareCard
      data={data}
      locale={locale}
      format={format}
      images={{ avatar, cover }}
      site={site}
    />,
    { ...CARD_SIZES[format], fonts: fontList, headers },
  );
}
