import { Suspense } from "react";
import { cookies } from "next/headers";

const MESSAGES: Record<string, string> = {
  cancelled: "Вход отменён.",
  invalid: "Не получилось проверить вход, попробуй ещё раз.",
  error: "osu! не ответил или ключи приложения неверные.",
};

async function AuthStatus({ searchParams }: { searchParams: Promise<{ auth?: string }> }) {
  const { auth } = await searchParams;
  if (!auth) return null;
  if (auth === "ok") {
    const username = (await cookies()).get("osu_stub_user")?.value;
    return (
      <p className="text-emerald-400">Вход работает{username ? `: привет, ${username}!` : "."}</p>
    );
  }
  return <p className="text-rose-400">{MESSAGES[auth] ?? MESSAGES.error}</p>;
}

/** Временная главная из каркаса (T1). Настоящую главную делает T8. */
export default function Home({ searchParams }: PageProps<"/">) {
  return (
    <main className="flex flex-1 flex-col items-center justify-center gap-6 px-4 text-center">
      <h1 className="text-4xl font-bold tracking-tight sm:text-6xl">
        Твой 2026 год в <span className="text-pink-400">osu!</span>
      </h1>
      <p className="max-w-md text-zinc-400">
        Сайт в разработке. Скоро здесь будут твои итоги года.
      </p>
      {/* Обычная ссылка, не <Link>: это переход на роут-обработчик с редиректом на osu.ppy.sh. */}
      {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
      <a
        href="/api/auth/login"
        className="rounded-full bg-pink-500 px-6 py-3 font-semibold text-white transition-colors hover:bg-pink-400"
      >
        Войти через osu!
      </a>
      <Suspense>
        <AuthStatus searchParams={searchParams as Promise<{ auth?: string }>} />
      </Suspense>
    </main>
  );
}
