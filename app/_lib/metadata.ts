import type { Metadata } from "next";
import { getDictionary } from "@/i18n";
import { getRequestLocale } from "@/i18n/server";

/**
 * Общие поля превью ссылки (issue #35). Next заменяет openGraph и twitter целиком, а не сливает,
 * поэтому страницы с localizedMetadata кладут полный блок. Картинки отдают
 * app/opengraph-image.tsx и app/twitter-image.tsx; вложенные страницы (/terms, /privacy)
 * их сами не наследуют, поэтому ссылки на них указаны явно.
 */
export const OPEN_GRAPH_BASE = { type: "website", siteName: "Reverse Arrow" } as const;
export const TWITTER_BASE = { card: "summary_large_image" } as const;

const SHARE_IMAGE = { width: 1200, height: 630, type: "image/png" } as const;

export function shareMetadata(title: string, description: string): Metadata {
  return {
    title,
    description,
    openGraph: {
      ...OPEN_GRAPH_BASE,
      title,
      description,
      images: [{ url: "/opengraph-image", alt: title, ...SHARE_IMAGE }],
    },
    twitter: {
      ...TWITTER_BASE,
      title,
      description,
      images: [{ url: "/twitter-image", alt: title, ...SHARE_IMAGE }],
    },
  };
}

/**
 * Заголовок вкладки и описание на языке запроса (issue #34). Читает cookie и заголовки,
 * поэтому страница с ним должна иметь динамическую часть в <Suspense> (у главной,
 * /privacy и /terms она есть).
 */
export async function localizedMetadata(
  pick?: (dict: ReturnType<typeof getDictionary>) => string,
): Promise<Metadata> {
  const dict = getDictionary(await getRequestLocale());
  const title = pick ? `${pick(dict)} · ${dict.brand.name}` : dict.meta.title;
  return shareMetadata(title, dict.meta.description);
}
