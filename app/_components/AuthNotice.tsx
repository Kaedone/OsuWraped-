import Link from "next/link";
import type { Dictionary } from "@/i18n";
import type { AuthError } from "@/app/_lib/auth-notice";
import { LoginButton } from "./LoginButton";

/** Экран ошибки входа: что случилось, без технических подробностей, и кнопка «Попробовать снова». */
export function AuthNotice({ error, dict }: { error: AuthError; dict: Dictionary }) {
  const text = dict.errors[error];
  return (
    <section
      role="alert"
      className="flex w-full max-w-md flex-col items-center gap-4 rounded-3xl border border-zinc-800 bg-zinc-900/60 px-6 py-8 text-center"
    >
      <h2 className="text-2xl font-bold">{text.title}</h2>
      <p className="text-zinc-400">{text.body}</p>
      <div className="flex flex-col items-center gap-3">
        <LoginButton>{dict.errors.retry}</LoginButton>
        <Link href="/" className="text-sm text-zinc-500 underline-offset-4 hover:underline">
          {dict.errors.dismiss}
        </Link>
      </div>
    </section>
  );
}
