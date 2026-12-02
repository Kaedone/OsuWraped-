import { cookies, headers } from "next/headers";
import { LOCALE_COOKIE, URL_LOCALE_HEADER, isLocale, pickLocale, type Locale } from "./locales";

/** Язык текущего запроса. Читает cookie и заголовки, поэтому вызывать внутри <Suspense>. */
export async function getRequestLocale(): Promise<Locale> {
  const [cookieStore, headerStore] = await Promise.all([cookies(), headers()]);
  return pickLocale({
    query: headerStore.get(URL_LOCALE_HEADER),
    cookie: cookieStore.get(LOCALE_COOKIE)?.value,
    acceptLanguage: headerStore.get("accept-language"),
  });
}

/** Язык из ?lang в адресе или null: его сохраняем во внутренних ссылках (withLocale). */
export async function getUrlLocale(): Promise<Locale | null> {
  const value = (await headers()).get(URL_LOCALE_HEADER);
  return isLocale(value) ? value : null;
}
