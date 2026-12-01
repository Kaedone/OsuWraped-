/** Главная кнопка: розовая, текст винный. */
export const PRIMARY_BUTTON =
  "inline-flex min-h-14 items-center justify-center rounded-2xl bg-rose px-8 py-4 text-lg font-extrabold text-wine transition-[background-color,transform] hover:bg-peach active:scale-[0.98] focus-visible:outline-3 focus-visible:outline-offset-4 focus-visible:outline-cream";

/** Обычная ссылка, не <Link>: это переход на роут-обработчик с редиректом на osu.ppy.sh. */
export function LoginButton({ children }: { children: React.ReactNode }) {
  return (
    <a href="/api/auth/login" className={PRIMARY_BUTTON}>
      {children}
    </a>
  );
}
