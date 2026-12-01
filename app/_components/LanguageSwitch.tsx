import { setLocale } from "@/app/actions";
import { LOCALES, type Locale } from "@/i18n";

const LABELS: Record<Locale, string> = { en: "EN", ru: "RU" };

export function LanguageSwitch({ current, label }: { current: Locale; label: string }) {
  return (
    <form
      action={setLocale}
      aria-label={label}
      className="bg-card flex gap-1 rounded-full p-1 text-sm font-semibold"
    >
      {LOCALES.map((locale) => (
        <button
          key={locale}
          type="submit"
          name="locale"
          value={locale}
          aria-pressed={locale === current}
          className="text-cream/70 hover:text-cream aria-pressed:bg-cream aria-pressed:text-wine min-h-9 rounded-full px-3 transition-colors"
        >
          {LABELS[locale]}
        </button>
      ))}
    </form>
  );
}
