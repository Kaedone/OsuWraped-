/**
 * Запрос пришёл с нашего сайта: защита изменяющих роутов (POST/PUT/DELETE) от CSRF
 * вдобавок к SameSite=Lax.
 *
 * Порядок проверок:
 * 1. Origin — современные браузеры шлют его на любой POST/DELETE.
 * 2. Sec-Fetch-Site — если Origin вырезан, но браузер говорит, откуда запрос.
 * 3. Referer — запасной путь для старых браузеров (наша Referrer-Policy
 *    strict-origin-when-cross-origin оставляет его для своих запросов).
 * Без всех трёх сигналов запрос отклоняется: браузер такой запрос не отправит,
 * а скрипту без cookie сессии изменять всё равно нечего.
 */
export function isSameOrigin(request: Request, appUrl: string): boolean {
  const expected = new URL(appUrl).origin;
  const headers = request.headers;

  const origin = headers.get("origin");
  if (origin) return origin === expected;

  const site = headers.get("sec-fetch-site");
  if (site) return site === "same-origin";

  const referer = headers.get("referer");
  if (referer) {
    try {
      return new URL(referer).origin === expected;
    } catch {
      return false;
    }
  }
  return false;
}
