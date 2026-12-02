import { withLocale, type Dictionary, type Locale } from "@/i18n";

type Props = { dict: Dictionary; urlLocale?: Locale | null };

/** Подвал: дисклеймер и ссылки на Политику и Условия. */
export function SiteFooter({ dict, urlLocale }: Props) {
  return (
    <footer className="text-cream/60 relative z-10 flex flex-col gap-2 px-4 pb-6 text-xs sm:flex-row sm:items-center sm:justify-between sm:px-8">
      <p>{dict.footer.disclaimer}</p>
      <nav className="-ml-2 flex gap-2 sm:ml-0">
        <a
          href={withLocale("/privacy", urlLocale)}
          className="hover:text-cream inline-flex min-h-11 items-center px-2 underline-offset-4 hover:underline"
        >
          {dict.footer.privacy}
        </a>
        <a
          href={withLocale("/terms", urlLocale)}
          className="hover:text-cream inline-flex min-h-11 items-center px-2 underline-offset-4 hover:underline"
        >
          {dict.footer.terms}
        </a>
      </nav>
    </footer>
  );
}

/** «Входя через osu!, ты принимаешь Условия и Политику» со ссылками: это и есть акцепт Условий. */
export function ConsentLine({ dict, urlLocale }: Props) {
  const [before, rest = ""] = dict.home.consent.split("{terms}");
  const [middle, after = ""] = rest.split("{privacy}");
  const link = "text-cream/80 hover:text-cream underline underline-offset-4";
  return (
    <p className="text-cream/60 max-w-sm text-xs">
      {before}
      <a href={withLocale("/terms", urlLocale)} className={link}>
        {dict.home.consentTerms}
      </a>
      {middle}
      <a href={withLocale("/privacy", urlLocale)} className={link}>
        {dict.home.consentPrivacy}
      </a>
      {after}
    </p>
  );
}
