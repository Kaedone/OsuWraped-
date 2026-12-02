import type { Metadata } from "next";
import { Suspense } from "react";
import { fill, getDictionary, withLocale, type Dictionary, type Locale } from "@/i18n";
import { getRequestLocale, getUrlLocale } from "@/i18n/server";
import { parseAuthError } from "@/app/_lib/auth-notice";
import { AuthNotice } from "@/app/_components/AuthNotice";
import { LanguageSwitch } from "@/app/_components/LanguageSwitch";
import { LoginButton, PRIMARY_BUTTON } from "@/app/_components/LoginButton";
import { AccountActions } from "@/app/_components/AccountActions";
import { Logo, SliderMotif } from "@/app/_components/Motif";
import { HtmlLang } from "@/app/_components/HtmlLang";
import { localizedMetadata } from "@/app/_lib/metadata";
import { seoMetadata } from "@/app/_lib/seo";
import { SiteJsonLd } from "@/app/_components/SiteJsonLd";
import { currentUserOrNull, type CurrentUser } from "@/app/_lib/current-user";
import { ConsentLine, SiteFooter } from "@/app/_components/SiteFooter";

/** Страница итогов (T9). */
const YEAR_PATH = "/year";

export async function generateMetadata({ searchParams }: PageProps<"/">): Promise<Metadata> {
  const [base, seo] = await Promise.all([localizedMetadata(), seoMetadata("/", searchParams)]);
  return { ...base, ...seo };
}

type HomeSearchParams = { auth?: string | string[]; deleted?: string | string[] };

/** Главная Reverse Arrow в стиле «Пульс 2»: как интро-слайд, только на весь экран. */
export default function Home({ searchParams }: PageProps<"/">) {
  return (
    <Suspense fallback={<LandingSkeleton />}>
      <Landing searchParams={searchParams as Promise<HomeSearchParams>} />
    </Suspense>
  );
}

/** Пока грузится главная: тот же тёмный фон и контуры заголовка и кнопки, без пустого экрана. */
function LandingSkeleton() {
  return (
    <div aria-hidden="true" className="flex flex-1 flex-col">
      <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col justify-center gap-8 px-4 py-12 max-sm:pt-24 sm:px-8">
        <div className="bg-card h-24 w-4/5 animate-pulse rounded-3xl motion-reduce:animate-none" />
        <div className="bg-card h-14 w-56 animate-pulse rounded-2xl motion-reduce:animate-none" />
      </main>
    </div>
  );
}

async function Landing({ searchParams }: { searchParams: Promise<HomeSearchParams> }) {
  const [locale, urlLocale, { auth, deleted }, user] = await Promise.all([
    getRequestLocale(),
    getUrlLocale(),
    searchParams,
    currentUserOrNull(),
  ]);
  const dict = getDictionary(locale);
  const error = parseAuthError(auth);

  return (
    <div lang={locale} className="ra-grain relative flex flex-1 flex-col overflow-hidden">
      <HtmlLang locale={locale} />
      <SiteJsonLd dict={dict} locale={locale} />
      {/* Слайдер в правом верхнем углу, в коробке 9:16, чтобы не растягивался; над заголовком, не под текстом. */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-0 right-0 aspect-[9/16] h-svh"
      >
        <SliderMotif d="M108 5 C92 11 100 27 84 31 C70 34 74 21 60 25" head={[60, 25]} />
      </div>

      <header className="relative z-10 flex items-center justify-between gap-4 px-4 pt-5 sm:px-8">
        <Logo name={dict.brand.name} />
        <LanguageSwitch current={locale} label={dict.home.languageLabel} />
      </header>

      <main className="relative z-10 mx-auto flex w-full max-w-2xl flex-1 flex-col justify-center gap-8 px-4 py-12 max-sm:pt-24 sm:px-8">
        {error ? (
          <AuthNotice error={error} dict={dict} urlLocale={urlLocale} />
        ) : (
          <Hero
            dict={dict}
            locale={locale}
            urlLocale={urlLocale}
            user={user}
            deleted={!!deleted && deleted !== "failed" && !user}
            deleteFailed={deleted === "failed" && !!user}
          />
        )}
      </main>

      <SiteFooter dict={dict} urlLocale={urlLocale} />
    </div>
  );
}

function Hero({
  dict,
  locale,
  urlLocale,
  user,
  deleted,
  deleteFailed,
}: {
  dict: Dictionary;
  locale: Locale;
  urlLocale: Locale | null;
  user: CurrentUser | null;
  deleted: boolean;
  /** «Удалить мои данные» не сработало: ничего не удалено, игрок всё ещё вошёл. */
  deleteFailed: boolean;
}) {
  return (
    <>
      <div className="flex flex-col gap-4">
        <p className="text-rose flex items-center gap-3 text-base font-semibold">
          <span aria-hidden="true" className="bg-rose h-1 w-6" />
          {dict.brand.tagline}
        </p>
        <h1 className="font-display max-w-[12ch] text-[clamp(2.75rem,12vw,5.5rem)] leading-[0.95] tracking-tight">
          {dict.brand.slogan}
        </h1>
      </div>

      {user ? (
        <div className="flex flex-col items-start gap-6">
          {deleteFailed && (
            <p role="alert" className="text-apricot max-w-md font-semibold">
              {dict.home.deleteFailed}
            </p>
          )}
          <div className="flex flex-col gap-1">
            <p className="font-display text-2xl">
              {user.username
                ? fill(dict.home.greeting, { name: user.username }, locale)
                : dict.home.greetingNoName}
            </p>
            <p className="text-cream/80">{dict.home.signedInBody}</p>
          </div>
          {/* Обычная ссылка: страница итогов сама уводит на /?auth=expired, если сессия кончилась. */}
          <a href={withLocale(YEAR_PATH, urlLocale)} className={PRIMARY_BUTTON}>
            {dict.home.openYear}
          </a>
          <AccountActions dict={dict} urlLocale={urlLocale} />
        </div>
      ) : (
        <>
          {deleted && (
            <p role="status" className="text-apricot font-semibold">
              {dict.home.deleted}
            </p>
          )}
          <p className="text-cream/85 max-w-md text-lg">{dict.home.lead}</p>
          <div className="flex flex-col items-start gap-3">
            <LoginButton urlLocale={urlLocale}>{dict.home.login}</LoginButton>
            <p className="text-cream/60 text-sm font-semibold">{dict.home.loginHint}</p>
            <ConsentLine dict={dict} urlLocale={urlLocale} />
          </div>
          <p className="text-cream/60 max-w-sm text-xs">{dict.home.privacy}</p>
        </>
      )}
    </>
  );
}
