import type { Dictionary } from "@/i18n";

/**
 * «Выйти» и «Удалить мои данные»: обычные POST-формы на роуты входа, работают без JS.
 * Удаление прячем за раскрывашкой с пояснением, чтобы его нельзя было нажать случайно.
 */
export function AccountActions({ dict }: { dict: Dictionary }) {
  return (
    <div className="flex flex-col items-center gap-4 text-sm">
      <form action="/api/auth/logout" method="post">
        <button
          type="submit"
          className="rounded-full border border-zinc-700 px-5 py-2 text-zinc-300 transition-colors hover:border-zinc-500 hover:text-zinc-100"
        >
          {dict.home.logout}
        </button>
      </form>
      <details className="group flex max-w-sm flex-col items-center">
        <summary className="cursor-pointer list-none text-zinc-500 underline-offset-4 hover:underline">
          {dict.home.deleteData}
        </summary>
        <div className="mt-3 flex flex-col items-center gap-3 rounded-2xl border border-rose-900/60 bg-rose-950/30 px-4 py-4">
          <p className="text-zinc-400">{dict.home.deleteExplain}</p>
          <form action="/api/auth/delete" method="post">
            <button
              type="submit"
              className="rounded-full bg-rose-600 px-5 py-2 font-semibold text-white transition-colors hover:bg-rose-500"
            >
              {dict.home.deleteConfirm}
            </button>
          </form>
        </div>
      </details>
    </div>
  );
}
