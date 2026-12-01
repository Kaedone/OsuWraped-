"use client";

import { useEffect, useState } from "react";

const PHRASE_MS = 2500;

/**
 * Экран загрузки, пока сервер собирает итоги (~6–8 с на 6–8 запросов к osu! API).
 * Фразы сменяются по кругу; после slowAfterMs появляется подсказка, что osu! загружен.
 * При prefers-reduced-motion кольцо не крутится.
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
      className="flex flex-col items-center gap-6 px-4 text-center"
    >
      <div
        aria-hidden="true"
        className="size-16 rounded-full border-4 border-zinc-800 border-t-pink-400 motion-safe:animate-spin"
      />
      <h1 className="text-2xl font-bold sm:text-3xl">{title}</h1>
      <p aria-live="polite" className="min-h-6 text-zinc-400">
        {phrases[index]}
      </p>
      {isSlow && <p className="max-w-sm text-sm text-zinc-500">{slow}</p>}
    </div>
  );
}
