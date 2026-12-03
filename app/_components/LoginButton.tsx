import { withLocale, type Locale } from "@/i18n/locales";

/** Главная кнопка: розовая, текст винный. */
export const PRIMARY_BUTTON =
  "inline-flex min-h-14 items-center justify-center rounded-2xl bg-rose px-8 py-4 text-lg font-extrabold text-wine transition-[background-color,scale] duration-150 ease-out hover:bg-peach active:scale-[0.98] focus-visible:outline-3 focus-visible:outline-offset-4 focus-visible:outline-cream";

/**
 * Обычная ссылка, не <Link>: это переход на роут-обработчик с редиректом на osu.ppy.sh.
 * ?lang из адреса передаём дальше, чтобы после входа итоги открылись на том же языке.
 */
export function LoginButton({
  children,
  urlLocale,
}: {
  children: React.ReactNode;
  urlLocale?: Locale | null;
}) {
  return (
    <a href={withLocale("/api/auth/login", urlLocale)} className={PRIMARY_BUTTON}>
      {children}
    </a>
  );
}
