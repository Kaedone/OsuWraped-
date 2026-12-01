/** Рендер карточки в PNG через next/og. Только для сервера. */

import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";
import type { Locale } from "@/i18n";
import type { WrappedData } from "@/types";
import { fetchImageAsDataUrl, type ImageFetcher } from "./images";
import { ShareCard } from "./ShareCard";
import { CARD_SIZES, CARD_THEME, type CardFormat } from "./theme";

// Шрифты «Пульс 2»: подмножества латиница + кириллица. Лицензии OFL рядом, в fonts/.
export const cardFonts = Promise.all([
  readFile(join(process.cwd(), "components/card/fonts/DelaGothicOne-400.ttf")),
  readFile(join(process.cwd(), "components/card/fonts/Onest-400.ttf")),
  readFile(join(process.cwd(), "components/card/fonts/Onest-600.ttf")),
  readFile(join(process.cwd(), "components/card/fonts/Onest-800.ttf")),
]).then(([dela, o400, o600, o800]) => [
  { name: CARD_THEME.display, data: dela, weight: 400 as const, style: "normal" as const },
  { name: CARD_THEME.text, data: o400, weight: 400 as const, style: "normal" as const },
  { name: CARD_THEME.text, data: o600, weight: 600 as const, style: "normal" as const },
  { name: CARD_THEME.text, data: o800, weight: 800 as const, style: "normal" as const },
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
  const [avatar, fontList] = await Promise.all([fetchImage(data.user.avatarUrl), cardFonts]);
  return new ImageResponse(
    <ShareCard data={data} locale={locale} format={format} avatar={avatar} site={site} />,
    { ...CARD_SIZES[format], fonts: fontList, headers },
  );
}
