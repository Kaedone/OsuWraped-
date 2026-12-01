/**
 * Общая картинка превью ссылки на сайт (Open Graph, 1200×630) в стиле «Пульс 2»:
 * название, слоган и мотив «слайдер с обратной стрелкой». Без данных игрока.
 * Только flex и инлайн-стили: Satori не понимает grid, классы и CSS-переменные.
 */

import type { CSSProperties } from "react";
import { getDictionary, type Locale } from "@/i18n";
import { arrowPath } from "@/components/slides/slider";
import { CARD_SIZES, CARD_THEME as T } from "./theme";

const { width: W, height: H } = CARD_SIZES.og;

const flex = (style: CSSProperties = {}): CSSProperties => ({ display: "flex", ...style });

// Слайдер справа: из нижнего края вверх, головка с обратной стрелкой у правого верхнего угла.
const SLIDER_D = "M760 690 C735 540 930 560 960 420 C978 336 990 300 1012 262";
const HEAD: [number, number] = [1030, 226];
const HEAD_R = 96;

function Slider() {
  return (
    <svg
      width={W}
      height={H}
      viewBox={`0 0 ${W} ${H}`}
      style={{ position: "absolute", left: 0, top: 0 }}
    >
      <circle
        cx={HEAD[0]}
        cy={HEAD[1]}
        r={HEAD_R * 1.42}
        fill="none"
        stroke={T.orange}
        strokeOpacity={0.55}
        strokeWidth={6}
      />
      <path
        d={SLIDER_D}
        fill="none"
        stroke={T.ink}
        strokeOpacity={0.9}
        strokeWidth={118}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d={SLIDER_D}
        fill="none"
        stroke={T.acc}
        strokeWidth={94}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle
        cx={HEAD[0]}
        cy={HEAD[1]}
        r={HEAD_R}
        fill={T.acc}
        stroke={T.ink}
        strokeWidth={HEAD_R * 0.18}
      />
      <path
        d={arrowPath(HEAD, HEAD_R)}
        fill="none"
        stroke={T.background}
        strokeWidth={HEAD_R * 0.24}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function SiteCard({ locale }: { locale: Locale }) {
  const t = getDictionary(locale);
  return (
    <div
      style={flex({
        position: "relative",
        width: W,
        height: H,
        background: T.background,
        color: T.ink,
        fontFamily: T.text,
        overflow: "hidden",
      })}
    >
      <Slider />
      <div
        style={flex({
          position: "absolute",
          left: 80,
          top: 72,
          bottom: 72,
          flexDirection: "column",
          justifyContent: "center",
          gap: 44,
        })}
      >
        <div
          style={flex({
            alignSelf: "flex-start",
            padding: "10px 22px",
            borderRadius: 999,
            border: `3px solid ${T.acc}`,
            color: T.acc,
            fontSize: 26,
            fontWeight: 800,
            letterSpacing: 1,
          })}
        >
          {t.brand.tagline}
        </div>
        <div style={flex({ flexDirection: "column" })}>
          <div
            style={flex({
              flexDirection: "column",
              fontFamily: T.display,
              fontSize: 128,
              lineHeight: 0.98,
              letterSpacing: -2,
            })}
          >
            <span>REVERSE</span>
            <span>ARROW</span>
          </div>
          <div style={flex({ marginTop: 30, fontSize: 44, fontWeight: 800, color: T.acc })}>
            {t.brand.slogan}
          </div>
        </div>
      </div>
    </div>
  );
}
