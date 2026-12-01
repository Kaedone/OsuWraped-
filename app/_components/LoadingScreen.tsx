"use client";

import { useEffect, useState } from "react";
import { ApproachMark } from "./Motif";

const PHRASE_MS = 2500;

/**
 * Экран загрузки, пока сервер собирает итоги (~6–8 с на 6–8 запросов к osu! API).
 * Фразы сменяются по кругу; после slowAfterMs появляется подсказка, что osu! загружен.
 * При prefers-reduced-motion круг подхода стоит на месте.
 */
export function LoadingScreen({
  title,
  phrases,
  slow,
  slowAfterMs = 15_000,
}: {
  title: string;
  phrases: readonly string[];
  slow: string;
  slowAfterMs?: number;
}) {
  const [index, setIndex] = useState(0);
  const [isSlow, setIsSlow] = useState(false);

  useEffect(() => {
    if (phrases.length < 2) return;
    const id = setInterval(() => setIndex((i) => (i + 1) % phrases.length), PHRASE_MS);
    return () => clearInterval(id);
  }, [phrases.length]);

  useEffect(() => {
    const id = setTimeout(() => setIsSlow(true), slowAfterMs);
    return () => clearTimeout(id);
  }, [slowAfterMs]);

  return (
    <div
      role="status"
      aria-busy="true"
      className="flex flex-col items-center gap-8 px-4 text-center"
    >
      <ApproachMark />
      <div className="flex flex-col items-center gap-3">
        <h1 className="font-display text-3xl leading-tight sm:text-4xl">{title}</h1>
        <p aria-live="polite" className="text-rose min-h-7 text-lg font-semibold">
          {phrases[index]}
        </p>
        {isSlow && <p className="text-cream/70 max-w-sm text-sm">{slow}</p>}
      </div>
    </div>
  );
}
