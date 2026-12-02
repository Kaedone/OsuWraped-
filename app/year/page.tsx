import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { StoryPlayer } from "@/components/slides";
import { getDictionary, withLocale, type Locale } from "@/i18n";
import { getRequestLocale, getUrlLocale } from "@/i18n/server";
import { AuthNotice } from "@/app/_components/AuthNotice";
import { HtmlLang } from "@/app/_components/HtmlLang";
import { LoadingScreen } from "@/app/_components/LoadingScreen";
import { parseRuleset } from "@/lib/wrapped/config";
import { getCurrentWrapped, wrappedErrorKind } from "@/lib/wrapped/server";
import type { WrappedData } from "@/types/wrapped";

export const metadata: Metadata = {
  title: "Reverse Arrow",
  robots: { index: false, follow: false },
};

type WrappedSearchParams = { ruleset?: string | string[] };

/**
 * Итог года вошедшего игрока. Пока сервер собирает данные (~5–8 с), показываем экран загрузки;
 * без входа ведём на главную (/?auth=expired), если osu! не ответил, показываем ошибку.
 */
export default function YearPage({ searchParams }: PageProps<"/year">) {
  return (
    <main className="flex flex-1 flex-col items-center justify-center">
      <Suspense
        fallback={
          // Язык берётся из cookie, поэтому и экран загрузки стримится в своей границе.
          <Suspense fallback={null}>
            <Loading />
          </Suspense>
        }
      >
        <Wrapped searchParams={searchParams as Promise<WrappedSearchParams>} />
      </Suspense>
    </main>
  );
}

async function Loading() {
  const locale = await getRequestLocale();
  return (
    <>
      <HtmlLang locale={locale} />
      <LoadingScreen {...getDictionary(locale).loading} />
    </>
  );
}

async function Wrapped({ searchParams }: { searchParams: Promise<WrappedSearchParams> }) {
  const [locale, urlLocale, { ruleset }] = await Promise.all([
    getRequestLocale(),
    getUrlLocale(),
    searchParams,
  ]);
  const result = await load(parseRuleset(ruleset));
  if (result.kind === "expired") redirect(withLocale("/?auth=expired", urlLocale));
  return (
    <>
      <HtmlLang locale={locale} />
      {result.kind === "unavailable" ? (
        <Unavailable locale={locale} urlLocale={urlLocale} />
      ) : (
        <StoryPlayer
          data={result.data}
          locale={locale}
          cardUrl={`/api/card?ruleset=${result.data.ruleset}`}
          capsuleUrl={`/api/capsule?ruleset=${result.data.ruleset}`}
        />
      )}
    </>
  );
}

type LoadResult = { kind: "ok"; data: WrappedData } | { kind: "expired" } | { kind: "unavailable" };

async function load(ruleset: ReturnType<typeof parseRuleset>): Promise<LoadResult> {
  try {
    const data = await getCurrentWrapped(ruleset);
    return data ? { kind: "ok", data } : { kind: "expired" };
  } catch (err) {
    if (wrappedErrorKind(err) === "expired") return { kind: "expired" };
    console.error("[wrapped]", err);
    return { kind: "unavailable" };
  }
}

function Unavailable({ locale, urlLocale }: { locale: Locale; urlLocale: Locale | null }) {
  return (
    <div className="px-4">
      <AuthNotice error="unavailable" dict={getDictionary(locale)} urlLocale={urlLocale} />
    </div>
  );
}
