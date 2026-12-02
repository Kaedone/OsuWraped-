import type { MetadataRoute } from "next";
import { INDEXED_PATHS, languageAlternates, localizedUrl } from "@/app/_lib/seo";
import { LOCALES } from "@/i18n/locales";

/**
 * Карта сайта: каждая индексируемая страница на каждом языке, со ссылками на другие
 * языковые версии (hreflang). Личных итогов здесь нет и не будет.
 */
export default function sitemap(): MetadataRoute.Sitemap {
  return INDEXED_PATHS.flatMap((path) =>
    LOCALES.map((locale) => ({
      url: localizedUrl(path, locale),
      changeFrequency: path === "/" ? ("weekly" as const) : ("monthly" as const),
      priority: path === "/" ? 1 : 0.3,
      alternates: { languages: languageAlternates(path) },
    })),
  );
}
