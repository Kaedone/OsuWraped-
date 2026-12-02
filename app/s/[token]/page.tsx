import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { fill, getDictionary, isLocale, withLocale, type Locale } from "@/i18n";
import { getRequestLocale, getUrlLocale } from "@/i18n/server";
import { HtmlLang } from "@/app/_components/HtmlLang";
import { PRIMARY_BUTTON } from "@/app/_components/LoginButton";
import { getDb } from "@/lib/db/client";
import { missingEnv, requireEnv } from "@/lib/env";
import { loadShared, sharePath, type SharedCard } from "@/lib/share";
import { CARD_SIZES } from "@/components/card/theme";

/**
 * Публичная ссылка «А какой год был у тебя?»: итоговая карточка игрока и кнопка «Узнать свой».
 * Только то, что игрок сам опубликовал (урезанный снимок, см. lib/share). Не индексируется.
 * Превью ссылки (og:image) — та же карточка 1200×630, на языке из ?lang ссылки, а без него
 * на языке, на котором игрок опубликовал карточку (/api/share отдаёт ссылку уже с ?lang).
 */

type Params = { token: string };

async function load(token: string): Promise<SharedCard | null> {
  try {
    return await loadShared(getDb(), token);
  } catch (err) {
    console.error("[s] load", err);
    return null;
  }
}

const NOINDEX = { index: false, follow: false } as const;

export async function generateMetadata({ params }: PageProps<"/s/[token]">): Promise<Metadata> {
  await connection();
  const [{ token }, urlLocale] = await Promise.all([params as Promise<Params>, getUrlLocale()]);
  const shared = await load(token);
  if (!shared) return { robots: NOINDEX };

  const locale: Locale = urlLocale ?? (isLocale(shared.locale) ? shared.locale : "en");
  const t = getDictionary(locale).share;
  const vars = { name: shared.card.user.username, year: String(shared.year) };
  const title = fill(t.pageTitle, vars, locale);
  const base = missingEnv(["appUrl"]).length ? "" : requireEnv(["appUrl"]).appUrl;
  const image = `${base}${sharePath(token)}/card?format=og&locale=${locale}`;
  return {
    title,
    description: t.pageDescription,
    robots: NOINDEX,
    openGraph: {
      title,
      description: t.pageDescription,
      type: "website",
      url: `${base}${withLocale(sharePath(token), locale)}`,
      images: [{ url: image, ...CARD_SIZES.og, alt: fill(t.cardAlt, vars, locale) }],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description: t.pageDescription,
      images: [image],
    },
  };
}

export default function SharedYearPage({ params }: PageProps<"/s/[token]">) {
  return (
    <Suspense fallback={<main className="flex-1" />}>
      <Shared params={params as Promise<Params>} />
    </Suspense>
  );
}

async function Shared({ params }: { params: Promise<Params> }) {
  const [{ token }, locale, urlLocale] = await Promise.all([
    params,
    getRequestLocale(),
    getUrlLocale(),
  ]);
  const shared = await load(token);
  const t = getDictionary(locale).share;
  const home = withLocale("/", urlLocale);

  if (!shared) {
    return (
      <main
        lang={locale}
        className="flex flex-1 flex-col items-center justify-center gap-6 px-4 py-12 text-center"
      >
        <HtmlLang locale={locale} />
        <h1 className="font-display text-3xl">{t.notFoundTitle}</h1>
        <p className="max-w-md opacity-80">{t.notFoundBody}</p>
        <Link href={home} className={PRIMARY_BUTTON}>
          {t.cta}
        </Link>
      </main>
    );
  }

  const vars = { name: shared.card.user.username, year: String(shared.year) };
  const { width, height } = CARD_SIZES.story;
  return (
    <main
      lang={locale}
      className="flex flex-1 flex-col items-center gap-6 px-4 py-8 text-center sm:py-12 lg:flex-row lg:justify-center lg:gap-16 lg:text-left"
    >
      <HtmlLang locale={locale} />
      {/* Картинку рисует тот же код, что и «Поделиться» (components/card), поэтому <img>. */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={`${sharePath(token)}/card?format=story&locale=${locale}`}
        width={width}
        height={height}
        alt={fill(t.cardAlt, vars, locale)}
        className="h-auto w-full max-w-sm rounded-3xl shadow-[0_0_0_2px_color-mix(in_srgb,var(--ra-cream)_18%,transparent)] lg:max-w-md"
      />
      <div className="flex max-w-sm flex-col items-center gap-5 lg:items-start">
        <h1 className="font-display text-3xl leading-tight sm:text-4xl">{t.heading}</h1>
        <p className="opacity-80">{fill(t.lead, vars, locale)}</p>
        <Link href={home} className={PRIMARY_BUTTON}>
          {t.cta}
        </Link>
      </div>
    </main>
  );
}
