/**
 * Карточка итога для шеринга в стиле «Пульс 2»: JSX для next/og (Satori).
 * Сторис 1080×1920 повторяет слайд «Итог» без кнопок, превью 1200×630 — макет из
 * design/osu-wrapped-puls-2.html. Только flex и инлайн-стили: grid, классы и CSS-переменные
 * Satori не понимает. Размеры считаем в «cqw» карточки: u(1) = 1% ширины.
 */

import type { CSSProperties } from "react";
import { getDictionary, type Locale } from "@/i18n";
import type { WrappedData } from "@/types";
import { capitalize } from "@/components/slides/format";
import { arrowPath, type SliderShape } from "@/components/slides/slider";
import {
  fitFont,
  initials,
  NAME_WIDTH,
  statFont,
  summaryStats,
  type Stat,
} from "@/components/slides/summary-stats";
import { CARD_SIZES, CARD_THEME as T, type CardFormat } from "./theme";

export interface ShareCardProps {
  data: WrappedData;
  locale: Locale;
  format: CardFormat;
  /** data: URL аватара или null (тогда круг с инициалами). */
  avatar: string | null;
  /** Адрес сайта в подвале, например «reversearrow.app». */
  site: string;
}

const flex = (style: CSSProperties = {}): CSSProperties => ({ display: "flex", ...style });

function Slider({
  shape,
  w,
  h,
  r,
  edge,
  body,
  style,
}: {
  shape: SliderShape;
  w: number;
  h: number;
  r: number;
  edge: number;
  body: number;
  style: CSSProperties;
}) {
  return (
    <svg
      viewBox={`0 0 ${w} ${h}`}
      preserveAspectRatio="xMidYMid meet"
      style={{ position: "absolute", ...style }}
    >
      <path
        d={shape.d}
        fill="none"
        stroke={T.ink}
        strokeOpacity={0.9}
        strokeWidth={edge}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d={shape.d}
        fill="none"
        stroke={T.acc}
        strokeWidth={body}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle
        cx={shape.head[0]}
        cy={shape.head[1]}
        r={r}
        fill={T.acc}
        stroke={T.ink}
        strokeWidth={r * 0.18}
      />
      <path
        d={arrowPath(shape.head, r)}
        fill="none"
        stroke={T.ink}
        strokeWidth={r * 0.24}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function Mark({ size }: { size: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24">
      <circle cx="12" cy="12" r="11" fill={T.acc} />
      <path
        d="M17.5 12H7.5M11.5 7.5 7 12l4.5 4.5"
        fill="none"
        stroke={T.background}
        strokeWidth="2.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function Avatar({ src, name, size }: { src: string | null; name: string; size: number }) {
  const style: CSSProperties = { width: size, height: size, borderRadius: size / 2, flexShrink: 0 };
  if (src) {
    return (
      // eslint-disable-next-line @next/next/no-img-element -- Satori понимает только <img>
      <img src={src} alt="" width={size} height={size} style={{ ...style, objectFit: "cover" }} />
    );
  }
  return (
    <div
      style={flex({
        ...style,
        background: T.acc2,
        color: T.background,
        alignItems: "center",
        justifyContent: "center",
        fontFamily: T.display,
        fontSize: size * 0.35,
      })}
    >
      {initials(name)}
    </div>
  );
}

function value(st: Stat): string {
  return st.id === "archetype" ? capitalize(st.value) : st.value;
}

function StatCell({ st, u, og }: { st: Stat; u: (n: number) => number; og?: boolean }) {
  const label = og ? st.label.toLowerCase() : st.label;
  if (st.wide) {
    return (
      <div
        style={flex({
          flexDirection: "column",
          width: "100%",
          background: T.acc,
          color: T.background,
          borderRadius: u(og ? 1.4 : 2),
          padding: og ? `${u(1.6)}px ${u(2.4)}px` : `${u(3)}px ${u(4)}px`,
          marginBottom: u(og ? 0 : 3.2),
        })}
      >
        {!og && (
          <div style={{ fontFamily: T.text, fontWeight: 600, fontSize: u(3.1), opacity: 0.8 }}>
            {label}
          </div>
        )}
        <div
          style={{
            fontFamily: T.display,
            fontSize: u(og ? 3.4 : 6.4),
            lineHeight: 1.05,
            marginTop: og ? 0 : u(1),
          }}
        >
          {value(st)}
        </div>
      </div>
    );
  }
  return (
    <div style={flex({ flexDirection: "column", width: "48%", marginBottom: u(og ? 2.2 : 3.2) })}>
      <div
        style={{ fontFamily: T.text, fontWeight: 600, fontSize: u(og ? 1.9 : 3.1), opacity: 0.65 }}
      >
        {label}
      </div>
      <div
        style={
          og
            ? {
                fontFamily: T.display,
                fontSize: u(4.4 * (st.value.length > 7 ? 0.66 : 1)),
                lineHeight: 1.05,
                marginTop: u(0.4),
                whiteSpace: "nowrap",
                overflow: "hidden",
                textOverflow: "ellipsis",
              }
            : {
                fontFamily: T.display,
                fontSize: u(statFont(st)),
                lineHeight: st.small ? 1.12 : 1.05,
                marginTop: u(1),
                // Название карты и маппер до двух строк, как на слайде «Итог».
                ...(st.small
                  ? { display: "block", lineClamp: 2, overflow: "hidden" }
                  : { whiteSpace: "nowrap" }),
              }
        }
      >
        {value(st)}
      </div>
    </div>
  );
}

/**
 * Слайдер между цифрами и слоганом. Высоту свободного места Satori заранее не скажет,
 * поэтому оцениваем её по числу строк (в u, 1% ширины): мало места — слайдера нет.
 */
function tailSlider(stats: Stat[]): { shape: SliderShape; h: number; height: number } | null {
  const cells = stats.filter((s) => !s.wide);
  const rows = Math.ceil(cells.length / 2);
  const wide = stats.find((s) => s.wide);
  const wideH = !wide ? 0 : wide.value.length > 14 ? 26 : 18;
  // Шапка без слайдера (ник во всю ширину), поэтому места под цифрами больше, чем раньше.
  const free = 121 - rows * 14.5 - wideH;
  if (free >= 60)
    return {
      shape: { d: "M10 48 C26 18 48 58 66 28 C74 14 82 16 88 22", head: [88, 22] },
      h: 60,
      height: 48,
    };
  if (free >= 20)
    return {
      shape: { d: "M8 21 C24 7 46 27 64 13 C74 5 82 7 90 11", head: [90, 11] },
      h: 30,
      height: Math.min(24, free - 4),
    };
  return null;
}

function StoryCard({ data, locale, avatar, site }: Omit<ShareCardProps, "format">) {
  const dict = getDictionary(locale);
  const W = CARD_SIZES.story.width;
  const u = (n: number) => (n * W) / 100;
  const stats = summaryStats(data, locale);
  const tail = tailSlider(stats);
  return (
    <div
      style={flex({
        width: "100%",
        height: "100%",
        background: T.background,
        color: T.ink,
        padding: `${u(9)}px ${u(7)}px ${u(7)}px`,
        fontFamily: T.text,
      })}
    >
      <div
        style={flex({
          position: "relative",
          flexDirection: "column",
          width: "100%",
          height: "100%",
          background: T.panel,
          borderRadius: u(4),
          overflow: "hidden",
        })}
      >
        <div
          style={flex({
            position: "relative",
            padding: `${u(4.6)}px ${u(5)}px ${u(5)}px`,
            alignItems: "center",
          })}
        >
          <Avatar src={avatar} name={data.user.username} size={u(12)} />
          <div style={flex({ flexDirection: "column", marginLeft: u(3) })}>
            <div
              style={{
                fontFamily: T.display,
                fontSize: u(fitFont(data.user.username, 5.4, NAME_WIDTH, 3.6)),
                lineHeight: 1.1,
                maxWidth: u(66),
                whiteSpace: "nowrap",
                overflow: "hidden",
                textOverflow: "ellipsis",
              }}
            >
              {data.user.username}
            </div>
            <div style={{ fontWeight: 600, fontSize: u(3.2), opacity: 0.75, marginTop: u(1) }}>
              {dict.brand.tagline}
            </div>
          </div>
        </div>
        <div
          style={flex({
            flexWrap: "wrap",
            justifyContent: "space-between",
            padding: `0 ${u(5)}px`,
          })}
        >
          {stats.map((st) => (
            <StatCell key={st.id} st={st} u={u} />
          ))}
        </div>
        <div style={flex({ position: "relative", flexGrow: 1 })}>
          {tail && (
            <Slider
              shape={tail.shape}
              w={100}
              h={tail.h}
              r={7.4}
              edge={13}
              body={10.4}
              style={{
                left: u(3),
                bottom: 0,
                width: u((80 * tail.height) / (0.8 * tail.h)),
                height: u(tail.height),
              }}
            />
          )}
        </div>
        <div
          style={{
            fontFamily: T.display,
            fontSize: u(7.4),
            lineHeight: 1.05,
            padding: `${u(2)}px ${u(5)}px ${u(4)}px`,
          }}
        >
          {dict.brand.slogan}
        </div>
        <div
          style={flex({
            alignItems: "center",
            padding: `${u(3.4)}px ${u(5)}px`,
            borderTop: `2px solid rgba(246,231,216,0.15)`,
            fontWeight: 600,
            fontSize: u(3.2),
          })}
        >
          <Mark size={u(4.6)} />
          <div style={{ fontFamily: T.display, fontSize: u(3.4), marginLeft: u(2) }}>
            {dict.brand.name}
          </div>
          <div style={{ marginLeft: "auto", color: T.acc }}>{site}</div>
        </div>
      </div>
    </div>
  );
}

function OgCard({ data, locale, avatar, site }: Omit<ShareCardProps, "format">) {
  const dict = getDictionary(locale);
  const W = CARD_SIZES.og.width;
  const u = (n: number) => (n * W) / 100;
  const stats = summaryStats(data, locale);
  const nums = stats.filter((s) => !s.wide && !s.small).slice(0, 4);
  const wide = stats.find((s) => s.wide);
  return (
    <div
      style={flex({
        position: "relative",
        width: "100%",
        height: "100%",
        background: T.background,
        color: T.ink,
        fontFamily: T.text,
        padding: `${u(5)}px ${u(5.5)}px`,
      })}
    >
      <Slider
        shape={{ d: "M62 46 C68 46 70 38 77 38 C84 38 86 44 91 44", head: [91, 44] }}
        w={100}
        h={52.5}
        r={4.4}
        edge={9}
        body={7}
        style={{ left: 0, top: 0, width: W, height: CARD_SIZES.og.height }}
      />
      <div
        style={flex({
          flexDirection: "column",
          justifyContent: "space-between",
          width: "50%",
          paddingRight: u(3),
        })}
      >
        <div style={flex({ alignItems: "center", fontFamily: T.display, fontSize: u(2.4) })}>
          <Mark size={u(3.4)} />
          <div style={{ marginLeft: u(1) }}>{`${dict.brand.name} · ${site}`}</div>
        </div>
        <div style={flex({ flexDirection: "column" })}>
          <Avatar src={avatar} name={data.user.username} size={u(13)} />
          <div style={{ fontFamily: T.display, fontSize: u(5), lineHeight: 1, marginTop: u(2) }}>
            {data.user.username}
          </div>
          <div style={{ fontWeight: 600, fontSize: u(2.2), opacity: 0.75, marginTop: u(1) }}>
            {dict.brand.tagline}
          </div>
        </div>
      </div>
      <div style={flex({ flexDirection: "column", width: "50%" })}>
        <div style={flex({ flexWrap: "wrap", justifyContent: "space-between" })}>
          {nums.map((st) => (
            <StatCell key={st.id} st={st} u={u} og />
          ))}
          {wide && <StatCell st={wide} u={u} og />}
        </div>
      </div>
    </div>
  );
}

export function ShareCard(props: ShareCardProps) {
  return props.format === "og" ? <OgCard {...props} /> : <StoryCard {...props} />;
}
