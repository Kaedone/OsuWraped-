import type { Metadata } from "next";
import { DEFAULT_LOCALE, getDictionary, type Locale } from "@/i18n";
import { getRequestLocale, getUrlLocale } from "@/i18n/server";

/**
 * Общие поля превью ссылки (issue #35). Next заменяет openGraph и twitter целиком, а не сливает,
 * поэтому каждая страница кладёт полный блок. Картинка на языке ссылки: /og/ru или /og/en
 * (app/og/[locale]/route.tsx).
 */
export const OPEN_GRAPH_BASE = { type: "website", siteName: "Reverse Arrow" } as const;
export const TWITTER_BASE = { card: "summary_large_image" } as const;

const SHARE_IMAGE = { width: 1200, height: 630, type: "image/png" } as const;

export function shareImageUrl(locale: Locale): string {
  return `/og/${locale}`;
}

/** openGraph и twitter целиком: заголовок, описание и картинка на языке `locale`. */
export function shareMetadata(
  title: string,
  description: string,
  locale: Locale,
): Pick<Metadata, "openGraph" | "twitter"> {
  const image = { url: shareImageUrl(locale), alt: title, ...SHARE_IMAGE };
  return {
    openGraph: {
      ...OPEN_GRAPH_BASE,
      locale: locale === "ru" ? "ru_RU" : "en_US",
      title,
      description,
      images: [image],
    },
    twitter: { ...TWITTER_BASE, title, description, images: [image] },
  };
}

/**
 * Метаданные по языку (issue #34). Заголовок вкладки на языке страницы (?lang, cookie,
 * браузер). Описание и превью ссылки, которые видят боты мессенджеров (у них нет нашей
 * cookie), по ?lang из ссылки, а для голой ссылки на английском (решение Тимофея).
 * Читает cookie и заголовки, поэтому страница с ним должна иметь динамическую часть
 * в <Suspense> (у главной, /privacy и /terms она есть).
 */
export async function localizedMetadata(
  pick?: (dict: ReturnType<typeof getDictionary>) => string,
): Promise<Metadata> {
  const [locale, urlLocale] = await Promise.all([getRequestLocale(), getUrlLocale()]);
  const dict = getDictionary(locale);
  const shareLocale = urlLocale ?? DEFAULT_LOCALE;
  const shareDict = getDictionary(shareLocale);
  const titleFor = (d: typeof dict) => (pick ? `${pick(d)} · ${d.brand.name}` : d.meta.title);
  return {
    title: titleFor(dict),
    description: shareDict.meta.description,
    ...shareMetadata(titleFor(shareDict), shareDict.meta.description, shareLocale),
  };
}
