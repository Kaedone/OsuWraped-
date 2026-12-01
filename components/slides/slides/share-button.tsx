"use client";

import { useEffect, useState } from "react";
import type { Dictionary, Locale } from "@/i18n";

/** Собрать адрес карточки: к базовому URL добавляем формат и язык. */
export function cardHref(base: string, locale: Locale, format: "story" | "og" = "story"): string {
  const url = new URL(base, "http://x");
  url.searchParams.set("format", format);
  url.searchParams.set("locale", locale);
  return base.startsWith("http") ? url.toString() : `${url.pathname}${url.search}`;
}

type State = { status: "loading" } | { status: "ready"; file: File } | { status: "error" };

/**
 * «Поделиться»: картинка-сторис через Web Share API, если браузер умеет делиться файлами,
 * иначе скачивание PNG. Картинку грузим заранее, при показе слайда: Safari разрешает
 * share() только сразу после тапа, долгий запрос между тапом и share() он не простит.
 */
export function ShareButton({
  cardUrl,
  locale,
  dict,
  year,
}: {
  cardUrl: string;
  locale: Locale;
  dict: Dictionary;
  year: number;
}) {
  const href = cardHref(cardUrl, locale);
  const [state, setState] = useState<State>({ status: "loading" });

  useEffect(() => {
    const ctrl = new AbortController();
    fetch(href, { signal: ctrl.signal, credentials: "same-origin" })
      .then(async (res) => {
        if (!res.ok) throw new Error(String(res.status));
        const blob = await res.blob();
        const file = new File([blob], `reverse-arrow-${year}.png`, { type: "image/png" });
        setState({ status: "ready", file });
      })
      .catch((e: unknown) => {
        if (!ctrl.signal.aborted) {
          console.error("card fetch failed", e);
          setState({ status: "error" });
        }
      });
    return () => ctrl.abort();
  }, [href, year]);

  const canShareFile =
    state.status === "ready" &&
    typeof navigator !== "undefined" &&
    typeof navigator.canShare === "function" &&
    navigator.canShare({ files: [state.file] });

  const download = () => {
    const a = document.createElement("a");
    if (state.status === "ready") {
      const url = URL.createObjectURL(state.file);
      a.href = url;
      a.download = state.file.name;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 10_000);
    } else {
      // Картинка не догрузилась: пусть браузер скачает её сам.
      a.href = href;
      a.download = `reverse-arrow-${year}.png`;
      a.click();
    }
  };

  const onClick = async () => {
    if (canShareFile && state.status === "ready") {
      try {
        await navigator.share({ files: [state.file], title: dict.meta.title });
        return;
      } catch (e) {
        // Пользователь закрыл меню «Поделиться»: ничего не делаем.
        if (e instanceof DOMException && e.name === "AbortError") return;
      }
    }
    download();
  };

  const btn =
    "rounded-full px-5 py-2 font-semibold transition-colors disabled:cursor-wait disabled:opacity-60";
  return (
    <div className="flex flex-wrap gap-2">
      <button
        type="button"
        onClick={onClick}
        disabled={state.status === "loading"}
        className={`${btn} bg-pink-500 text-white hover:bg-pink-400`}
      >
        {canShareFile ? dict.slides.summary.share : dict.slides.summary.download}
      </button>
    </div>
  );
}
