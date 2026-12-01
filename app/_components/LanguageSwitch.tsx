"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useTransition } from "react";
import { LOCALE_COOKIE, LOCALES, withLocale, type Locale } from "@/i18n/locales";

const LABELS: Record<Locale, string> = { en: "EN", ru: "RU" };
const YEAR_SECONDS = 60 * 60 * 24 * 365;

/**
 * EN/RU: запоминает выбор в cookie на год и меняет ?lang в адресе (router.replace), чтобы
 * ссылкой из адресной строки можно было поделиться на этом языке. Без JS это обычные
 * ссылки с ?lang: язык сменится, cookie нет.
 */
export function LanguageSwitch({ current, label }: { current: Locale; label: string }) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [pending, startTransition] = useTransition();
  const query = searchParams.toString();
  const here = query ? `${pathname}?${query}` : pathname;

  return (
    <nav
      aria-label={label}
      aria-busy={pending}
      className="bg-card flex gap-1 rounded-full p-1 text-sm font-semibold"
    >
      {LOCALES.map((locale) => {
        const href = withLocale(here, locale);
        return (
          <a
            key={locale}
            href={href}
            hrefLang={locale}
            aria-current={locale === current ? "true" : undefined}
            onClick={(event) => {
              if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
              event.preventDefault();
              document.cookie = `${LOCALE_COOKIE}=${locale}; path=/; max-age=${YEAR_SECONDS}; samesite=lax`;
              startTransition(() => router.replace(href, { scroll: false }));
            }}
            className="text-cream/70 hover:text-cream aria-[current]:bg-cream aria-[current]:text-wine inline-flex min-h-9 items-center rounded-full px-3 transition-colors"
          >
            {LABELS[locale]}
          </a>
        );
      })}
    </nav>
  );
}
