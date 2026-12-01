/**
 * Общие куски слайдов. Стиль временный и нейтральный: финальный придёт из треда
 * дизайна, поэтому цвета и шрифты держим в нескольких классах здесь.
 */

import type { ReactNode } from "react";
import { comparisonLine, type Dictionary, type Locale } from "@/i18n";
import type { Comparison, MapRef, Reliability } from "@/types";
import { starsValue } from "../format";
import styles from "../player/player.module.css";

export function SlideFrame({
  kicker,
  children,
  footer,
  background,
}: {
  kicker?: ReactNode;
  children: ReactNode;
  footer?: ReactNode;
  background?: string;
}) {
  return (
    <div className="relative flex h-full flex-col px-6 pt-16 pb-14">
      {background && <Backdrop url={background} />}
      {kicker && (
        <p
          className={`${styles.enter} relative text-sm font-semibold tracking-wide text-pink-300 uppercase`}
        >
          {kicker}
        </p>
      )}
      <div className={`${styles.enter} relative flex flex-1 flex-col justify-center gap-5`}>
        {children}
      </div>
      {footer && <div className={`${styles.enter} relative text-sm text-zinc-300`}>{footer}</div>}
    </div>
  );
}

/** Картинка (обложка карты) на фон с затемнением. Через CSS, без next/image: хосты чужие. */
export function Backdrop({ url }: { url: string }) {
  return (
    <div aria-hidden className="absolute inset-0 -z-0">
      <div
        className="absolute inset-0 bg-cover bg-center opacity-40"
        style={{ backgroundImage: `url("${url}")` }}
      />
      <div className="absolute inset-0 bg-gradient-to-b from-zinc-950/60 via-zinc-950/80 to-zinc-950" />
    </div>
  );
}

export function BigNumber({ children, unit }: { children: ReactNode; unit?: ReactNode }) {
  return (
    <p className="text-6xl leading-none font-black tracking-tight tabular-nums sm:text-7xl">
      {children}
      {unit && <span className="ml-2 text-2xl font-bold text-zinc-300">{unit}</span>}
    </p>
  );
}

export function Lead({ children }: { children: ReactNode }) {
  return <p className="text-xl leading-snug text-zinc-100">{children}</p>;
}

/** Заголовок слайда: фраза из словаря. */
export function Headline({ children }: { children: ReactNode }) {
  return <h2 className="text-4xl leading-tight font-black text-balance">{children}</h2>;
}

/** Сравнение среди игроков сайта по правилам i18n (ниже 50% и при малой выборке скрыто). */
export function ComparisonLine({
  comparison,
  dict,
  locale,
}: {
  comparison: Comparison | null;
  dict: Dictionary;
  locale: Locale;
}) {
  const text = comparisonLine(comparison, dict, locale);
  if (!text) return null;
  return <p className="text-base text-emerald-300">{text}</p>;
}

/** Подпись о точности данных. Для точных данных ничего не рисует. */
export function ReliabilityNote({
  reliability,
  dict,
}: {
  reliability: Reliability | "allModes";
  dict: Dictionary;
}) {
  if (reliability === "exact") return null;
  return (
    <span className="inline-block rounded-full border border-zinc-500/60 px-2 py-0.5 text-xs text-zinc-300">
      {dict.reliability[reliability]}
    </span>
  );
}

export function MapTitle({ map, locale }: { map: MapRef; locale: Locale }) {
  return (
    <div className="space-y-1">
      <p className="text-3xl leading-tight font-bold">{map.title}</p>
      <p className="text-lg text-zinc-300">{map.artist}</p>
      <p className="text-sm text-zinc-400">
        [{map.version}] · {starsValue(map.starRating, locale)} · {map.mapperName}
      </p>
    </div>
  );
}

export function Pill({ children }: { children: ReactNode }) {
  return (
    <span className="rounded-md bg-white/10 px-2 py-1 text-sm font-semibold tabular-nums">
      {children}
    </span>
  );
}

export function Avatar({ url, size = 96 }: { url: string; size?: number }) {
  return (
    <div
      aria-hidden
      className="shrink-0 rounded-2xl bg-zinc-800 bg-cover bg-center"
      style={{ width: size, height: size, backgroundImage: `url("${url}")` }}
    />
  );
}

/** Флаг из кода страны (региональные индикаторы Unicode). */
export function flag(countryCode: string): string {
  const cc = countryCode.toUpperCase();
  if (!/^[A-Z]{2}$/.test(cc)) return "";
  return String.fromCodePoint(...[...cc].map((c) => 0x1f1e6 + c.charCodeAt(0) - 65));
}
