import { notFound } from "next/navigation";
import { getDictionary, LOCALES } from "@/i18n";
import { AUTH_ERRORS } from "@/app/_lib/auth-notice";
import { AuthNotice } from "@/app/_components/AuthNotice";
import { LoadingScreen } from "@/app/_components/LoadingScreen";

/**
 * Витрина экранов главной для разработки и скриншотов: загрузка и все ошибки входа на двух языках.
 * В продакшене страницы нет.
 */
export default function Preview() {
  if (process.env.NODE_ENV === "production") notFound();
  return (
    <main className="flex flex-col gap-16 px-4 py-12">
      {LOCALES.map((locale) => {
        const dict = getDictionary(locale);
        return (
          <section key={locale} lang={locale} className="flex flex-col items-center gap-10">
            <h2 className="text-sm tracking-widest text-zinc-500 uppercase">{locale}</h2>
            <LoadingScreen {...dict.loading} slowAfterMs={0} />
            {AUTH_ERRORS.map((error) => (
              <AuthNotice key={error} error={error} dict={dict} />
            ))}
          </section>
        );
      })}
    </main>
  );
}
