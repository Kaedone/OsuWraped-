import Link from "next/link";
import { Suspense } from "react";
import { getDictionary, withLocale } from "@/i18n";
import { getRequestLocale, getUrlLocale } from "@/i18n/server";
import { HtmlLang } from "@/app/_components/HtmlLang";
import { ERROR_BUTTON_PRIMARY, ErrorScreen } from "@/app/_components/ErrorScreen";
import { SiteFooter } from "@/app/_components/SiteFooter";

/** 404: «Miss». Язык из cookie и заголовков, поэтому внутри <Suspense>. */
export default function NotFound() {
  return (
    <Suspense fallback={<main className="flex-1" />}>
      <NotFoundContent />
    </Suspense>
  );
}

async function NotFoundContent() {
  const [locale, urlLocale] = await Promise.all([getRequestLocale(), getUrlLocale()]);
  const dict = getDictionary(locale);
  const t = dict.notFound;
  return (
    <div lang={locale} className="relative flex flex-1 flex-col">
      <HtmlLang locale={locale} />
      <ErrorScreen
        brand={dict.brand.name}
        big={t.code}
        frame={t.frame}
        title={t.title}
        body={t.body}
        footer={<SiteFooter dict={dict} urlLocale={urlLocale} />}
      >
        <Link href={withLocale("/", urlLocale)} className={ERROR_BUTTON_PRIMARY}>
          {t.home}
        </Link>
      </ErrorScreen>
    </div>
  );
}
