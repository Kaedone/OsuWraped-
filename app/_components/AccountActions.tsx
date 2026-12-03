import { withLocale, type Dictionary, type Locale } from "@/i18n";

/**
 * «Выйти» и «Удалить мои данные»: обычные POST-формы на роуты входа, работают без JS.
 * Удаление прячем за раскрывашкой с пояснением, чтобы его нельзя было нажать случайно.
 */
export function AccountActions({
  dict,
  urlLocale,
}: {
  dict: Dictionary;
  urlLocale?: Locale | null;
}) {
  return (
    <div className="flex flex-col items-start gap-4 text-sm">
      <form action={withLocale("/api/auth/logout", urlLocale)} method="post">
        <button
          type="submit"
          className="bg-cream/10 text-cream hover:bg-cream/20 min-h-11 rounded-2xl px-5 font-semibold transition-[background-color,scale] duration-150 ease-out active:not-disabled:scale-[0.98]"
        >
          {dict.home.logout}
        </button>
      </form>
      <details className="flex max-w-sm flex-col">
        <summary className="text-cream/60 hover:text-cream cursor-pointer list-none font-semibold underline-offset-4 hover:underline">
          {dict.home.deleteData}
        </summary>
        <div className="bg-card mt-3 flex flex-col items-start gap-3 rounded-2xl px-4 py-4">
          <p className="text-cream/80">{dict.home.deleteExplain}</p>
          <form action={withLocale("/api/auth/delete", urlLocale)} method="post">
            <button
              type="submit"
              className="bg-raspberry text-cream min-h-11 rounded-2xl px-5 font-extrabold transition-[background-color,scale] duration-150 ease-out hover:bg-[#d23c5a] active:not-disabled:scale-[0.98]"
            >
              {dict.home.deleteConfirm}
            </button>
          </form>
        </div>
      </details>
    </div>
  );
}
