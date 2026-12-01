import { ImageResponse } from "next/og";
import { SiteCard } from "@/components/card/SiteCard";
import { cardFonts } from "@/components/card/render";
import { CARD_SIZES } from "@/components/card/theme";
import { getDictionary, DEFAULT_LOCALE } from "@/i18n";

// То же, что opengraph-image: X берёт twitter:image.
const LOCALE = DEFAULT_LOCALE;

export const alt = getDictionary(LOCALE).meta.title;
export const size = CARD_SIZES.og;
export const contentType = "image/png";

export default async function Image() {
  return new ImageResponse(<SiteCard locale={LOCALE} />, {
    ...size,
    fonts: await cardFonts,
  });
}
