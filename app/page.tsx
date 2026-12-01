import { Suspense } from "react";
import { cookies } from "next/headers";
import { fill, getDictionary, type Dictionary, type Locale } from "@/i18n";
import { getRequestLocale } from "@/i18n/server";
import { parseAuthError } from "@/app/_lib/auth-notice";
import { AuthNotice } from "@/app/_components/AuthNotice";
import { LanguageSwitch } from "@/app/_components/LanguageSwitch";
import { LoginButton } from "@/app/_components/LoginButton";

type HomeSearchParams = { auth?: string | string[] };

/** Главная Reverse Arrow: название, слоган, «Войти через osu!» и экраны ошибок входа. */
export default function Home({ searchParams }: PageProps<"/">) {
  return (
    <Suspense fallback={<main className="flex-1" />}>
      <Landing searchParams={searchParams as Promise<HomeSearchParams>} />
    </Suspense>
  );
}

async function Landing({ searchParams }: { searchParams: Promise<HomeSearchParams> }) {
  const [locale, { auth }] = await Promise.all([getRequestLocale(), searchParams]);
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
          <Hero dict={dict} locale={locale} signedIn={auth === "ok"} />
        )}
      </main>

      <footer className="px-4 pb-6 text-center text-xs text-zinc-500">
        {dict.footer.disclaimer}
      </footer>
    </div>
  );
}

async function Hero({
  dict,
  locale,
  signedIn,
}: {
  dict: Dictionary;
  locale: Locale;
  signedIn: boolean;
}) {
  // Временный привет от заглушки входа (cookie живёт минуту). Уйдёт, когда появятся сессии.
  const stubUser = signedIn ? (await cookies()).get("osu_stub_user")?.value : undefined;

  return (
    <>
      <div className="flex flex-col items-center gap-3">
        <p className="text-sm tracking-[0.2em] text-pink-400 uppercase">{dict.brand.tagline}</p>
        <h1 className="text-5xl font-bold tracking-tight sm:text-7xl">{dict.brand.name}</h1>
        <p className="text-2xl font-semibold text-zinc-200 sm:text-3xl">{dict.brand.slogan}</p>
      </div>
      <p className="max-w-md text-zinc-400">{dict.home.lead}</p>
      {stubUser ? (
        <p role="status" className="text-emerald-400">
          {fill(dict.home.signedIn, { name: stubUser }, locale)}
        </p>
      ) : (
        <div className="flex flex-col items-center gap-3">
          <LoginButton>{dict.home.login}</LoginButton>
          <p className="text-sm text-zinc-500">{dict.home.loginHint}</p>
        </div>
      )}
      <p className="max-w-sm text-xs text-zinc-500">{dict.home.privacy}</p>
    </>
  );
}
