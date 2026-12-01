/**
 * Общие куски слайдов в стиле «Пульс 2». Классы в slides.module.css, цвета слайда
 * приходят переменными --bg/--ink/--acc/--acc2 от плеера (palette.ts).
 */

import type { CSSProperties, ReactNode } from "react";
import { comparisonLine, type Dictionary, type Locale } from "@/i18n";
import type { Comparison, Reliability } from "@/types";
import { percentParts } from "../format";
import { arrowPath, SLIDE_VIEWBOX, type SliderShape } from "../slider";
import s from "./slides.module.css";

export { s as css };

/** Класс появления с задержкой: rise(2) → «rise d2». */
export const rise = (step: 1 | 2 | 3 | 4 = 1) =>
  step === 1 ? s.rise : `${s.rise} ${s[`d${step}` as "d2"]}`;

export function Slide({ children }: { children: ReactNode }) {
  return <article className={s.slide}>{children}</article>;
}

/** Толстый слайдер с обратной стрелкой. Рисуется под текстом, в пустой зоне. */
export function Slider({
  shape,
  viewBox = SLIDE_VIEWBOX,
  r = 7.4,
}: {
  shape: SliderShape;
  viewBox?: { w: number; h: number };
  r?: number;
}) {
  return (
    <svg
      className={s.sl}
      viewBox={`0 0 ${viewBox.w} ${viewBox.h}`}
      preserveAspectRatio="none"
      aria-hidden
    >
      <path className={s.edge} d={shape.d} />
      <path className={s.body} d={shape.d} />
      <g className={s.head}>
        <circle cx={shape.head[0]} cy={shape.head[1]} r={r} />
        <path d={arrowPath(shape.head, r)} />
      </g>
    </svg>
  );
}

/** Знак Reverse Arrow: круг с обратной стрелкой. */
export function Mark() {
  return (
    <svg className={s.mark} viewBox="0 0 24 24" aria-hidden>
      <circle cx="12" cy="12" r="11" />
      <path d="M17.5 12H7.5M11.5 7.5 7 12l4.5 4.5" />
    </svg>
  );
}

/** Фраза с процентами, выделенными акцентом. */
export function Emph({ text }: { text: string }) {
  return <>{percentParts(text).map((p, i) => (p.strong ? <b key={i}>{p.text}</b> : p.text))}</>;
}

/** Сравнение среди игроков сайта (правила i18n: ниже 50% и при малой выборке скрыто). */
export function ComparisonLine({
  comparison,
  dict,
  locale,
  step = 4,
}: {
  comparison: Comparison | null;
  dict: Dictionary;
  locale: Locale;
  step?: 1 | 2 | 3 | 4;
}) {
  const text = comparisonLine(comparison, dict, locale);
  if (!text) return null;
  return (
    <p className={`${s.cmp} ${rise(step)}`}>
      <Emph text={text} />
    </p>
  );
}

/** Показывать ли сравнительную графику: те же правила, что у строки. */
export function showComparison(
  c: Comparison | null,
  dict: Dictionary,
  locale: Locale,
): c is Comparison {
  return comparisonLine(c, dict, locale) != null;
}

/** Сетка из 100 точек: закрашены те, у кого меньше, кольцо — ты. */
export function Dots({ percentile }: { percentile: number }) {
  const p = Math.min(99, Math.max(0, Math.round(percentile)));
  return (
    <div className={s.dots} aria-hidden>
      {Array.from({ length: 100 }, (_, k) => (
        <i
          key={k}
          className={k < p ? s.lo : k === p ? s.me : s.hi}
          style={{ "--k": k } as CSSProperties}
        />
      ))}
    </div>
  );
}

/** Шкала 0–100% с меткой «ты здесь». */
export function Scale({ percentile, label }: { percentile: number; label: string }) {
  const p = Math.min(100, Math.max(0, percentile));
  return (
    <div className={`${s.scale} ${rise(3)}`} aria-hidden>
      <span className={s.pin} style={{ left: `${Math.min(Math.max(p, 8), 92)}%` }}>
        {label}
      </span>
      <div className={s.bar}>
        <i style={{ width: `${p}%` }} />
      </div>
      <div className={s.ax}>
        <span>0%</span>
        <span>50%</span>
        <span>100%</span>
      </div>
    </div>
  );
}

const RELIABILITY_KEYS = ["estimate", "all_time", "last_90_days"] as const;

/** Подпись о точности данных. Для точных данных ничего не рисует. */
export function ReliabilityNote({
  reliability,
  dict,
}: {
  reliability: Reliability | "allModes";
  dict: Dictionary;
}) {
  if (reliability === "exact") return null;
  if (reliability !== "allModes" && !RELIABILITY_KEYS.includes(reliability)) return null;
  return <span className={s.tag}>{dict.reliability[reliability]}</span>;
}

/** Обложка карты; без картинки остаются полосы акцентов. */
export function Cover({ url }: { url: string }) {
  return (
    <div className={s.cover} aria-hidden>
      <div style={{ backgroundImage: `url("${url}")` }} />
    </div>
  );
}

/** Круг-аватар: картинка поверх инициалов. */
export function Avatar({
  url,
  fallback,
  className = "",
}: {
  url: string;
  fallback: string;
  className?: string;
}) {
  return (
    <div className={`${s.av} ${className}`} aria-hidden>
      <span>{fallback}</span>
      <div
        style={{
          position: "absolute",
          inset: 0,
          borderRadius: "50%",
          backgroundImage: `url("${url}")`,
          backgroundSize: "cover",
          backgroundPosition: "center",
        }}
      />
    </div>
  );
}
