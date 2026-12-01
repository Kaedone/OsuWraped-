import { setLocale } from "@/app/actions";
import { LOCALES, type Locale } from "@/i18n";

const LABELS: Record<Locale, string> = { en: "EN", ru: "RU" };

export function LanguageSwitch({ current, label }: { current: Locale; label: string }) {
  return (
    <form action={setLocale} aria-label={label} className="flex gap-1 text-sm">
      {LOCALES.map((locale) => (
        <button
          key={locale}
          type="submit"
          name="locale"
          value={locale}
          aria-pressed={locale === current}
          className="rounded-full px-3 py-1 text-zinc-400 transition-colors hover:text-zinc-100 aria-pressed:bg-zinc-800 aria-pressed:text-zinc-100"
        >
          {LABELS[locale]}
        </button>
      ))}
    </form>
  );
}
