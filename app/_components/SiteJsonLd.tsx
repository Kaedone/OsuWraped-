import type { Dictionary, Locale } from "@/i18n";
import { localizedUrl, siteUrl } from "@/app/_lib/seo";

/**
 * Структурированные данные для поисковиков (schema.org, JSON-LD) на главной: имя сайта
 * для выдачи Google и описание веб-приложения. Только данные, на странице не видно.
 */
export function SiteJsonLd({ dict, locale }: { dict: Dictionary; locale: Locale }) {
  const base = siteUrl();
  const url = localizedUrl("/", locale, base);
  const data = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebSite",
        "@id": `${base}/#website`,
        url: `${base}/`,
        name: dict.brand.name,
        description: dict.meta.description,
        inLanguage: locale,
      },
      {
        "@type": "WebApplication",
        "@id": `${base}/#app`,
        url,
        name: dict.brand.name,
        description: dict.meta.description,
        inLanguage: locale,
        applicationCategory: "EntertainmentApplication",
        operatingSystem: "Any",
        browserRequirements: "Requires JavaScript",
        isAccessibleForFree: true,
        isPartOf: { "@id": `${base}/#website` },
      },
    ],
  };
  return (
    <script
      type="application/ld+json"
      // Экранируем «<», чтобы строка из словаря не закрыла тег script.
      dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, "\\u003c") }}
    />
  );
}
