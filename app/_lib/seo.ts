import type { Metadata } from "next";
import { LOCALES, isLocale, type Locale } from "@/i18n/locales";
import { seoEnv } from "@/lib/env";

/**
 * SEO: адрес сайта, языковые версии страниц (hreflang), canonical и коды подтверждения
 * для Google Search Console и Яндекс.Вебмастера.
 *
 * Язык в адресе: английская версия живёт по адресу без параметра (бот без cookie и
 * Accept-Language и так видит английский), русская по ?lang=ru. Так у каждой языковой
 * версии свой адрес, и поисковик может показать русскую страницу русскоязычным.
 */

/** Страницы, которые хотим видеть в поиске. Итоги (/year) и API закрыты в robots.ts. */
export const INDEXED_PATHS = ["/", "/privacy", "/terms"] as const;
export type IndexedPath = (typeof INDEXED_PATHS)[number];

/** Публичный адрес сайта без слэша в конце: APP_URL, иначе продовый адрес Vercel. */
export function siteUrl(source: Record<string, string | undefined> = process.env): string {
  const fromEnv = source.APP_URL?.trim();
  if (fromEnv) return fromEnv.replace(/\/+$/, "");
  const vercel = source.VERCEL_PROJECT_PRODUCTION_URL?.trim();
  if (vercel) return `https://${vercel.replace(/\/+$/, "")}`;
  return "http://localhost:3000";
}

/** Адрес языковой версии: ("/terms", "ru") → https://…/terms?lang=ru, для en без параметра. */
export function localizedUrl(path: IndexedPath, locale: Locale, base = siteUrl()): string {
  const url = `${base}${path === "/" ? "/" : path}`;
  return locale === "en" ? url : `${url}?lang=${locale}`;
}

/** Все языковые версии страницы плюс x-default (английская, она же адрес без языка). */
export function languageAlternates(path: IndexedPath, base = siteUrl()): Record<string, string> {
  const languages: Record<string, string> = {};
  for (const locale of LOCALES) languages[locale] = localizedUrl(path, locale, base);
  languages["x-default"] = localizedUrl(path, "en", base);
  return languages;
}

type SearchParams = Record<string, string | string[] | undefined>;

/**
 * canonical и hreflang для индексируемой страницы. canonical указывает на чистый адрес
 * языковой версии: служебные параметры (?auth=…, ?deleted=…) в поиск не попадают.
 */
export async function seoMetadata(
  path: IndexedPath,
  searchParams?: Promise<SearchParams>,
): Promise<Metadata> {
  const lang = searchParams ? (await searchParams).lang : undefined;
  const locale: Locale = isLocale(lang) ? lang : "en";
  const { google, yandex } = seoEnv();
  const verification =
    google || yandex ? { ...(google ? { google } : {}), ...(yandex ? { yandex } : {}) } : undefined;
  return {
    alternates: { canonical: localizedUrl(path, locale), languages: languageAlternates(path) },
    ...(verification && path === "/" ? { verification } : {}),
  };
}
