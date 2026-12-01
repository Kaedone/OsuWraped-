import type { Metadata } from "next";
import { DEFAULT_LOCALE, getDictionary } from "@/i18n";
import { getRequestLocale, getUrlLocale } from "@/i18n/server";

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
  const shareDict = getDictionary(urlLocale ?? DEFAULT_LOCALE);
  return {
    title: pick ? `${pick(dict)} · ${dict.brand.name}` : dict.meta.title,
    description: shareDict.meta.description,
  };
}
