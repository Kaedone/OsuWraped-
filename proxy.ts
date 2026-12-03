import { NextResponse, type NextRequest } from "next/server";
import { LOCALE_PARAM, URL_LOCALE_HEADER, isLocale } from "@/i18n/locales";

/**
 * Язык из адреса (?lang=ru|en) передаём страницам заголовком запроса: так его видят и
 * серверные компоненты, и generateMetadata. Чужой заголовок с тем же именем затираем.
 */
export function proxy(request: NextRequest) {
  const canonical = canonicalRedirect(request.nextUrl, request.headers.get("host"));
  if (canonical) return NextResponse.redirect(canonical, 308);

  const lang = request.nextUrl.searchParams.get(LOCALE_PARAM);
  const requestHeaders = new Headers(request.headers);
  requestHeaders.delete(URL_LOCALE_HEADER);
  if (isLocale(lang)) requestHeaders.set(URL_LOCALE_HEADER, lang);
  return NextResponse.next({ request: { headers: requestHeaders } });
}

export const config = {
  // Всё, кроме статики сборки и файлов из public.
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:png|jpg|jpeg|svg|webp|ico|mp3|ogg|woff2?)$).*)",
  ],
};

/**
 * Старый адрес *.vercel.app в продакшене ведёт на свой домен из APP_URL (308, путь и
 * параметры сохраняются). API не трогаем: его вызывают cron Vercel и мониторинг, а
 * POST после редиректа не повторяется. Превью-деплои и локальная разработка не затронуты.
 */
export function canonicalRedirect(
  url: URL,
  host: string | null,
  env: Record<string, string | undefined> = process.env,
): string | null {
  if (env.VERCEL_ENV !== "production" || !host) return null;
  const requestHost = host.toLowerCase().split(":")[0];
  if (!requestHost.endsWith(".vercel.app")) return null;
  if (url.pathname === "/api" || url.pathname.startsWith("/api/")) return null;

  let target: URL;
  try {
    target = new URL(env.APP_URL?.trim() ?? "");
  } catch {
    return null;
  }
  if (target.protocol !== "https:" || target.hostname.endsWith(".vercel.app")) return null;
  return `${target.origin}${url.pathname}${url.search}`;
}
