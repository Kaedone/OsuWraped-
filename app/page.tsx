import { Suspense } from "react";
import { fill, getDictionary, type Dictionary, type Locale } from "@/i18n";
import { getRequestLocale } from "@/i18n/server";
import { parseAuthError } from "@/app/_lib/auth-notice";
import { AuthNotice } from "@/app/_components/AuthNotice";
import { LanguageSwitch } from "@/app/_components/LanguageSwitch";
import { LoginButton } from "@/app/_components/LoginButton";
import { AccountActions } from "@/app/_components/AccountActions";
import { currentUserOrNull, type CurrentUser } from "@/app/_lib/current-user";

/** Страница итогов (T9). */
const YEAR_PATH = "/wrapped";

type HomeSearchParams = { auth?: string | string[]; deleted?: string | string[] };

/** Главная Reverse Arrow: название, слоган, «Войти через osu!» и экраны ошибок входа. */
export default function Home({ searchParams }: PageProps<"/">) {
  return (
    <Suspense fallback={<main className="flex-1" />}>
      <Landing searchParams={searchParams as Promise<HomeSearchParams>} />
    </Suspense>
  );
}

async function Landing({ searchParams }: { searchParams: Promise<HomeSearchParams> }) {
  const [locale, { auth, deleted }, user] = await Promise.all([
    getRequestLocale(),
    searchParams,
    currentUserOrNull(),
  ]);
  const dict = getDictionary(locale);
  const error = parseAuthError(auth);

  return (
    <div lang={locale} className="flex flex-1 flex-col">
      <header className="flex justify-end px-4 pt-4 sm:px-8">
        <LanguageSwitch current={locale} label={dict.home.languageLabel} />
      </header>

      <main className="flex flex-1 flex-col items-center justify-center gap-8 px-4 py-12 text-center">
        {error ? (
          <AuthNotice error={error} dict={dict} />
        ) : (
          <Hero dict={dict} locale={locale} user={user} deleted={!!deleted && !user} />
        )}
      </main>

      <footer className="px-4 pb-6 text-center text-xs text-zinc-500">
        {dict.footer.disclaimer}
      </footer>
    </div>
  );
}

function Hero({
  dict,
  locale,
  user,
  deleted,
}: {
  dict: Dictionary;
  locale: Locale;
  user: CurrentUser | null;
  deleted: boolean;
}) {
  return (
    <>
      <div className="flex flex-col items-center gap-3">
        <p className="text-sm tracking-[0.2em] text-pink-400 uppercase">{dict.brand.tagline}</p>
        <h1 className="text-5xl font-bold tracking-tight sm:text-7xl">{dict.brand.name}</h1>
        <p className="text-2xl font-semibold text-zinc-200 sm:text-3xl">{dict.brand.slogan}</p>
      </div>
      {user ? (
        <div className="flex flex-col items-center gap-6">
          <div className="flex flex-col items-center gap-2">
            <p className="text-2xl font-semibold">
              {user.username
                ? fill(dict.home.greeting, { name: user.username }, locale)
                : dict.home.greetingNoName}
            </p>
            <p className="text-zinc-400">{dict.home.signedInBody}</p>
          </div>
          {/* Обычная ссылка: страница итогов сама уводит на /?auth=expired, если сессия кончилась. */}
          <a
            href={YEAR_PATH}
            className="inline-flex items-center justify-center rounded-full bg-pink-500 px-8 py-4 text-lg font-semibold text-white transition-colors hover:bg-pink-400 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-pink-300"
          >
            {dict.home.openYear}
          </a>
          <AccountActions dict={dict} />
        </div>
      ) : (
        <>
          {deleted && (
            <p role="status" className="text-emerald-400">
              {dict.home.deleted}
            </p>
          )}
          <p className="max-w-md text-zinc-400">{dict.home.lead}</p>
          <div className="flex flex-col items-center gap-3">
            <LoginButton>{dict.home.login}</LoginButton>
            <p className="text-sm text-zinc-500">{dict.home.loginHint}</p>
          </div>
          <p className="max-w-sm text-xs text-zinc-500">{dict.home.privacy}</p>
        </>
      )}
    </>
  );
}
