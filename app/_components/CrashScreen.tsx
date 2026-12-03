"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { getDictionary, pickLocale, withLocale, LOCALE_COOKIE, LOCALE_PARAM } from "@/i18n";
import { playComboBreak } from "@/app/_lib/combo-break-sound";
import { ERROR_BUTTON_PRIMARY, ERROR_BUTTON_SECONDARY, ErrorScreen } from "./ErrorScreen";

const COMBO = 237;

/** Язык в браузере: ?lang, cookie, язык браузера. На сервере и при гидрации всегда английский. */
function useBrowserLocale() {
  return useSyncExternalStore(
    () => () => undefined,
    () => {
      const cookie = document.cookie
        .split("; ")
        .find((c) => c.startsWith(`${LOCALE_COOKIE}=`))
        ?.split("=")[1];
      return pickLocale({
        query: new URLSearchParams(location.search).get(LOCALE_PARAM),
        cookie,
        acceptLanguage: navigator.languages?.join(",") ?? navigator.language,
      });
    },
    () => "en" as const,
  );
}

/**
 * Страница сбоя (app/error.tsx): комбо рухнуло с 237 до 0. Звук играет сам, если браузер
 * разрешил; иначе при первом нажатии на странице. Нажатие на комбо играет его снова.
 */
export function CrashScreen({ error, retry }: { error: unknown; retry: () => void }) {
  const locale = useBrowserLocale();
  const dict = getDictionary(locale);
  const t = dict.crash;
  const [combo, setCombo] = useState(COMBO);

  useEffect(() => {
    console.error(error);
  }, [error]);

  useEffect(() => {
    if (playComboBreak()) return;
    const once = () => {
      playComboBreak();
      cleanup();
    };
    const cleanup = () => {
      window.removeEventListener("pointerdown", once);
      window.removeEventListener("keydown", once);
    };
    window.addEventListener("pointerdown", once);
    window.addEventListener("keydown", once);
    return cleanup;
  }, []);

  // Счётчик падает с 237 до 0 за ~0,8 с; без анимации (reduced motion) сразу 0.
  useEffect(() => {
    const duration = window.matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 800;
    let frame = 0;
    const start = performance.now();
    const tick = (now: number) => {
      const p = Math.min(1, (now - start) / Math.max(duration, 1));
      setCombo(Math.round(COMBO * (1 - p)));
      if (p < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, []);

  return (
    <div lang={locale} className="relative flex flex-1 flex-col">
      <ErrorScreen
        brand={dict.brand.name}
        big={
          <button
            type="button"
            onClick={() => playComboBreak()}
            aria-label={t.soundHint}
            title={t.soundHint}
            className="font-display cursor-pointer text-left"
          >
            {/* У Dela Gothic One нет tabular-nums: даём каждой цифре одну ширину, чтобы счётчик не дёргался. */}
            {String(combo)
              .split("")
              .map((d, i) => (
                <span key={i} className="inline-block w-[0.93em] text-center">
                  {d}
                </span>
              ))}
            <span className="text-rose text-[0.3em]">x</span>
            <span className="sr-only"> {t.comboLabel}</span>
          </button>
        }
        frame={t.frame}
        title={t.title}
        body={t.body}
      >
        <button type="button" onClick={() => retry()} className={ERROR_BUTTON_PRIMARY}>
          {t.retry}
        </button>
        {/* Обычная ссылка, а не next/link: после сбоя перезагружаем страницу целиком. */}
        <a href={withLocale("/", null)} className={ERROR_BUTTON_SECONDARY}>
          {t.home}
        </a>
      </ErrorScreen>
    </div>
  );
}
