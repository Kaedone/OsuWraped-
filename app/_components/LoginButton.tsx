/** Обычная ссылка, не <Link>: это переход на роут-обработчик с редиректом на osu.ppy.sh. */
export function LoginButton({ children }: { children: React.ReactNode }) {
  return (
    <a
      href="/api/auth/login"
      className="inline-flex items-center justify-center rounded-full bg-pink-500 px-8 py-4 text-lg font-semibold text-white transition-colors hover:bg-pink-400 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-pink-300"
    >
      {children}
    </a>
  );
}
