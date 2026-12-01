import { NextResponse, type NextRequest } from "next/server";
import { LOCALE_PARAM, URL_LOCALE_HEADER, isLocale } from "@/i18n/locales";

/**
 * Язык из адреса (?lang=ru|en) передаём страницам заголовком запроса: так его видят и
 * серверные компоненты, и generateMetadata. Чужой заголовок с тем же именем затираем.
 */
export function proxy(request: NextRequest) {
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
