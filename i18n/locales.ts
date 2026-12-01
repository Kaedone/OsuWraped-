/** Языки интерфейса. Английский основной (для шеринга), русский по языку браузера. */
export const LOCALES = ["en", "ru"] as const;
export type Locale = (typeof LOCALES)[number];
export const DEFAULT_LOCALE: Locale = "en";

/** Cookie с выбором языка из переключателя. */
export const LOCALE_COOKIE = "lang";

/** Параметр адреса: /?lang=ru. Ссылка с ним показывает этот язык, cookie не трогает. */
export const LOCALE_PARAM = "lang";

/**
 * Заголовок запроса, в который proxy.ts кладёт ?lang из адреса: серверные компоненты
 * и generateMetadata не видят адрес, а заголовки видят.
 */
export const URL_LOCALE_HEADER = "x-ra-lang";

/**
 * Язык из ?lang, с которым игрок нажал «Войти через osu!». Живёт 10 минут на /api/auth,
 * пока игрок на osu.ppy.sh, чтобы callback вернул его на /year?lang=… того же языка.
 */
export const RETURN_LOCALE_COOKIE = "ra_return_lang";

export function isLocale(value: unknown): value is Locale {
  return typeof value === "string" && (LOCALES as readonly string[]).includes(value);
}

/**
 * Язык по заголовку Accept-Language: первый поддерживаемый с учётом q.
 * "ru-RU,ru;q=0.9,en;q=0.8" → "ru". Языки без поддержки пропускаем.
 */
export function localeFromAcceptLanguage(header: string | null | undefined): Locale | null {
  if (!header) return null;
  const ranked = header
    .split(",")
    .map((part, index) => {
      const [tag, ...params] = part.trim().split(";");
      const q = params.map((p) => p.trim()).find((p) => p.startsWith("q="));
      const weight = q ? Number(q.slice(2)) : 1;
      return { base: tag.trim().toLowerCase().split("-")[0], weight, index };
    })
    .filter((x) => x.base && Number.isFinite(x.weight) && x.weight > 0)
    .sort((a, b) => b.weight - a.weight || a.index - b.index);
  return ranked.map((x) => x.base).find(isLocale) ?? null;
}

/** Порядок: ?lang в адресе, потом выбор в cookie, потом язык браузера, потом английский. */
export function pickLocale(input: {
  query?: string | null;
  cookie?: string | null;
  acceptLanguage?: string | null;
}): Locale {
  if (isLocale(input.query)) return input.query;
  if (isLocale(input.cookie)) return input.cookie;
  return localeFromAcceptLanguage(input.acceptLanguage) ?? DEFAULT_LOCALE;
}

/**
 * Внутренняя ссылка с языком из адреса: withLocale("/terms", "ru") → "/terms?lang=ru".
 * Без языка (null) ссылка остаётся как есть. Другие параметры и #якорь сохраняются.
 */
export function withLocale(href: string, locale: Locale | null | undefined): string {
  if (!locale) return href;
  const hashAt = href.indexOf("#");
  const hash = hashAt >= 0 ? href.slice(hashAt) : "";
  const rest = hashAt >= 0 ? href.slice(0, hashAt) : href;
  const queryAt = rest.indexOf("?");
  const path = queryAt >= 0 ? rest.slice(0, queryAt) : rest;
  const params = new URLSearchParams(queryAt >= 0 ? rest.slice(queryAt + 1) : "");
  params.set(LOCALE_PARAM, locale);
  return `${path}?${params.toString()}${hash}`;
}
