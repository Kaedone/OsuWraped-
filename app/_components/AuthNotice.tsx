import Link from "next/link";
import { withLocale, type Dictionary, type Locale } from "@/i18n";
import type { AuthError } from "@/app/_lib/auth-notice";
import { LoginButton } from "./LoginButton";

/** Экран ошибки входа: что случилось, без технических подробностей, и кнопка «Попробовать снова». */
export function AuthNotice({
  error,
  dict,
  urlLocale,
}: {
  error: AuthError;
  dict: Dictionary;
  urlLocale?: Locale | null;
}) {
  const text = dict.errors[error];
  return (
    <section
      role="alert"
      className="bg-card flex w-full max-w-md flex-col items-start gap-4 rounded-3xl px-6 py-8 text-left shadow-[0_0_0_2px_color-mix(in_srgb,var(--ra-cream)_18%,transparent)]"
    >
      <h2 className="font-display text-3xl leading-tight">{text.title}</h2>
      <p className="text-cream/80">{text.body}</p>
      <div className="mt-2 flex w-full flex-col items-stretch gap-3 sm:flex-row sm:items-center">
        <LoginButton urlLocale={urlLocale}>{dict.errors.retry}</LoginButton>
        <Link
          href={withLocale("/", urlLocale)}
          className="text-cream/70 hover:text-cream px-4 py-3 text-center font-semibold underline-offset-4 hover:underline"
        >
          {dict.errors.dismiss}
        </Link>
      </div>
    </section>
  );
}
