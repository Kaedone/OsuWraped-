import type { MetadataRoute } from "next";

/** Индексируем главную и юридические страницы; личные итоги и API закрыты (issue #36). */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", allow: ["/", "/privacy", "/terms"], disallow: ["/api/", "/year"] },
  };
}
