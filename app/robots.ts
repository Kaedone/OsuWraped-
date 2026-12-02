import type { MetadataRoute } from "next";
import { siteUrl } from "@/app/_lib/seo";

/**
 * Индексируем главную и юридические страницы; личные итоги, API и витрины для разработки
 * закрыты (issue #36). Карта сайта перечисляет обе языковые версии страниц.
 */
export default function robots(): MetadataRoute.Robots {
  const base = siteUrl();
  return {
    rules: {
      userAgent: "*",
      allow: ["/", "/privacy", "/terms"],
      disallow: ["/api/", "/year", "/dev/", "/preview"],
    },
    sitemap: `${base}/sitemap.xml`,
  };
}
