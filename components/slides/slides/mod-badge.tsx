/**
 * Значки модов в стиле «Пульс 2»: скруглённый шестиугольник-наклейка с обводкой цвета
 * текста слайда, своя пиктограмма и подпись. Нарисованы с нуля, это не ассеты osu!.
 * Цвет заливки по группе мода (облегчают / усложняют / скорость / прочие), из палитры
 * «Закат мягкий» (RA_HEX), чтобы значок выглядел одинаково на любом слайде.
 */

import type { ReactNode } from "react";
import { RA_HEX } from "../palette";
import { css } from "./ui";

type Group = "easy" | "hard" | "speed" | "other" | "none";

const GROUP: Record<string, Group> = {
  EZ: "easy",
  NF: "easy",
  HT: "easy",
  DC: "easy",
  HR: "hard",
  SD: "hard",
  PF: "hard",
  HD: "hard",
  FL: "hard",
  DT: "speed",
  NC: "speed",
};

const FILL: Record<Group, { bg: string; fg: string }> = {
  easy: { bg: RA_HEX.apricot, fg: RA_HEX.wine },
  hard: { bg: RA_HEX.rose, fg: RA_HEX.wine },
  // Малиновый чуть темнее токена: крем на #c2324f даёт 4,49:1, а нужно ≥ 4,5:1 (WCAG AA).
  speed: { bg: "#c0304d", fg: RA_HEX.cream },
  other: { bg: RA_HEX.peach, fg: RA_HEX.wine },
  none: { bg: RA_HEX.wine, fg: RA_HEX.cream },
};

/** Пиктограммы в сетке 100×100, центр около (50, 38). */
const line = {
  fill: "none",
  strokeWidth: 6,
  strokeLinecap: "round",
  strokeLinejoin: "round",
} as const;

function glyph(mod: string, c: string): ReactNode {
  switch (mod) {
    case "NM":
      return (
        <>
          <circle cx="50" cy="38" r="12" stroke={c} {...line} />
          <circle cx="50" cy="38" r="3.5" fill={c} />
        </>
      );
    case "EZ":
      return (
        <>
          <circle cx="50" cy="38" r="14" stroke={c} {...line} />
          <path d="M43 40 Q50 46 57 40" stroke={c} {...line} strokeWidth={4.5} />
        </>
      );
    case "NF":
      return (
        <path
          d="M50 53 C29 40 32 24 43 25 C47 25.5 49.5 29 50 31 C50.5 29 53 25.5 57 25 C68 24 71 40 50 53Z"
          fill={c}
        />
      );
    case "HT":
    case "DC":
      return (
        <>
          <circle cx="50" cy="38" r="13" stroke={c} {...line} />
          <path d="M50 25 A13 13 0 0 0 50 51 Z" fill={c} />
        </>
      );
    case "HR":
      return (
        <path
          d="M29 51 L43 28 L51 40 L57 32 L71 51 Z"
          fill={c}
          stroke={c}
          strokeWidth={3}
          strokeLinejoin="round"
        />
      );
    case "SD":
      return (
        <path
          d="M55 22 L37 42 L49 42 L45 56 L64 34 L51 34 Z"
          fill={c}
          stroke={c}
          strokeWidth={2.5}
          strokeLinejoin="round"
        />
      );
    case "PF":
      return (
        <path
          d="M50 24 L53.8 33.7 L64.3 34.4 L56.2 41 L58.8 51.1 L50 45.5 L41.2 51.1 L43.8 41 L35.7 34.4 L46.2 33.7Z"
          fill={c}
          stroke={c}
          strokeWidth={2.5}
          strokeLinejoin="round"
        />
      );
    case "DT":
      return <path d="M33 26 L45 38 L33 50 M52 26 L64 38 L52 50" stroke={c} {...line} />;
    case "NC":
      return (
        <>
          <path d="M56 50 L56 24 Q65 27 66 35" stroke={c} {...line} strokeWidth={5} />
          <ellipse cx="49" cy="50" rx="8" ry="6" fill={c} transform="rotate(-20 49 50)" />
        </>
      );
    case "HD":
      return (
        <path
          d="M31 34 Q50 52 69 34 M39 43 L35 50 M50 46 L50 53 M61 43 L65 50"
          stroke={c}
          {...line}
          strokeWidth={5}
        />
      );
    case "FL":
      return (
        <>
          <circle cx="50" cy="38" r="7" fill={c} />
          <path
            d="M50 21 L50 25 M50 51 L50 55 M33 38 L37 38 M63 38 L67 38 M38 26 L41 29 M59 47 L62 50 M62 26 L59 29 M41 47 L38 50"
            stroke={c}
            {...line}
            strokeWidth={4}
          />
        </>
      );
    case "SO":
      return (
        <>
          <path d="M62 31 A13 13 0 1 0 63 43" stroke={c} {...line} />
          <path d="M57 26 L64 30 L59 37" stroke={c} {...line} strokeWidth={5} />
        </>
      );
    case "TD":
      return (
        <>
          <circle cx="50" cy="46" r="5.5" fill={c} />
          <path
            d="M40 38 A13 13 0 0 1 60 38 M33 31 A22 22 0 0 1 67 31"
            stroke={c}
            {...line}
            strokeWidth={4.5}
          />
        </>
      );
    default:
      return null;
  }
}

/** Шестиугольник остриём вверх, R=44 от центра (50, 50). */
const HEX = "50 6 88.1 28 88.1 72 50 94 11.9 72 11.9 28";

/**
 * Значок мода. size="lg": пиктограмма и подпись, size="sm": только подпись (мелко
 * пиктограмма не читается). mod="NM" — без модов; label — подпись для NM на языке слайда.
 * decorative: значок скрыт от скринридера, когда то же сказано текстом рядом.
 */
export function ModBadge({
  mod,
  size = "lg",
  label,
  decorative = false,
}: {
  mod: string;
  size?: "lg" | "sm";
  label?: string;
  decorative?: boolean;
}) {
  const g = mod === "NM" ? "none" : (GROUP[mod] ?? "other");
  const { bg, fg } = FILL[g];
  const pic = size === "lg" ? glyph(mod, fg) : null;
  const text = mod === "NM" ? "NM" : mod;
  return (
    <span
      className={`${css.mod} ${size === "sm" ? css.modSm : ""}`}
      title={decorative ? undefined : (label ?? text)}
    >
      <svg
        viewBox="0 0 100 100"
        {...(decorative ? { "aria-hidden": true } : { role: "img", "aria-label": label ?? text })}
      >
        <polygon
          points={HEX}
          fill={bg}
          stroke="var(--ink)"
          strokeWidth={7}
          strokeLinejoin="round"
        />
        {pic}
        <text
          x="50"
          y={pic ? 79 : 61}
          textAnchor="middle"
          fill={fg}
          fontSize={pic ? 21 : 32}
          style={{ font: `400 ${pic ? 21 : 32}px var(--ra-font-display)` }}
        >
          {text}
        </text>
      </svg>
    </span>
  );
}
