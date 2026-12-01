import type { Metadata } from "next";
import { getDictionary } from "@/i18n";
import { getRequestLocale } from "@/i18n/server";

/**
 * Заголовок вкладки и описание на языке запроса (issue #34). Читает cookie и заголовки,
 * поэтому страница с ним должна иметь динамическую часть в <Suspense> (у главной,
 * /privacy и /terms она есть).
 */
export async function localizedMetadata(
  pick?: (dict: ReturnType<typeof getDictionary>) => string,
): Promise<Metadata> {
  const dict = getDictionary(await getRequestLocale());
  return {
    title: pick ? `${pick(dict)} · ${dict.brand.name}` : dict.meta.title,
    description: dict.meta.description,
  };
}
