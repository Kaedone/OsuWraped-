"use client";

import { useEffect } from "react";
import type { Locale } from "@/i18n";

/**
 * Ставит <html lang> по языку запроса (issue #34). Корневой layout статический, а язык
 * берётся из cookie, поэтому lang правим на клиенте, как только страница отрисовалась.
 * Рендерить внутри той же <Suspense>-границы, где известен язык.
 */
export function HtmlLang({ locale }: { locale: Locale }) {
  useEffect(() => {
    document.documentElement.lang = locale;
  }, [locale]);
  return null;
}
