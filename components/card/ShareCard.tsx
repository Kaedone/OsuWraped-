/**
 * Карточка итога для шеринга: JSX для next/og (Satori). Только flex и инлайн-стили:
 * grid, классы Tailwind и CSS-переменные Satori не понимает.
 */

import type { CSSProperties } from "react";
import { fill, formatNumber, getDictionary, type Locale } from "@/i18n";
import type { WrappedData } from "@/types";
import { percentValue, splitMods } from "@/components/slides/format";
import { archetypeName } from "@/components/slides/archetype-name";
import { playerStrings } from "@/components/slides/strings";
import { CARD_THEME as T, type CardFormat } from "./theme";

export interface CardImages {
  avatar: string | null; // data: URL
  cover: string | null; // data: URL обложки топ-карты (или профиля)
}

export interface ShareCardProps {
  data: WrappedData;
  locale: Locale;
  format: CardFormat;
  images: CardImages;
  /** Адрес сайта в подвале, например «reversearrow.app». */
  site: string;
}

export interface Stat {
  id: "plays" | "hours" | "topPlay" | "rank" | "mods" | "medals" | "archetype";
  label: string;
  value: string;
  sub?: string;
}

/** Что показать на карточке: только блоки, для которых есть данные (нули не рисуем). */
export function cardStats(data: WrappedData, locale: Locale): Stat[] {
  const dict = getDictionary(locale);
  const s = playerStrings(locale).stats;
  const out: Stat[] = [];
  if (data.plays && data.plays.total > 0)
    out.push({ id: "plays", label: s.plays, value: formatNumber(data.plays.total, locale) });
  if (data.hours && data.hours.value > 0)
    out.push({ id: "hours", label: s.hours, value: `≈ ${formatNumber(data.hours.value, locale)}` });
  if (data.topPlays) {
    const b = data.topPlays.best;
    out.push({
      id: "topPlay",
      label: s.topPlay,
      value: `${formatNumber(b.pp, locale)}pp`,
      sub: `${b.map.artist} — ${b.map.title}`,
    });
  }
  if (data.rank?.current != null)
    out.push({
      id: "rank",
      label: s.rank,
      value: `#${formatNumber(data.rank.current, locale)}`,
      sub:
        data.rank.topPercent != null
          ? fill(dict.slides.rank.topAll, {
              y: percentValue(data.rank.topPercent, locale),
              mode: dict.rulesets[data.ruleset],
            }).replace(/\.$/, "")
          : undefined,
    });
  const mods = data.topPlays?.favouriteMods[0];
  if (mods) {
    out.push({
      id: "mods",
      label: playerStrings(locale).labels.mods,
      value: splitMods(mods.combo).join("+") || dict.slides.noMods,
    });
  }
  if (data.medals && data.medals.countInYear > 0)
    out.push({
      id: "medals",
      label: s.medals,
      value: formatNumber(data.medals.countInYear, locale),
    });
  if (data.archetype)
    out.push({
      id: "archetype",
      label: s.archetype,
      value: archetypeName(data.archetype.id, dict),
    });
  return out;
}

const flex = (style: CSSProperties = {}): CSSProperties => ({ display: "flex", ...style });

function Panel({ stat, scale, wide }: { stat: Stat; scale: number; wide?: boolean }) {
  return (
    <div
      style={flex({
        flexDirection: "column",
        width: wide ? "100%" : "48.5%",
        padding: 28 * scale,
        borderRadius: 28 * scale,
        background: T.panel,
        marginBottom: 20 * scale,
      })}
    >
      <div style={{ fontSize: 30 * scale, color: T.muted }}>{stat.label}</div>
      <div style={{ fontSize: 64 * scale, fontWeight: 800, lineHeight: 1.1 }}>{stat.value}</div>
      {stat.sub && (
        <div style={{ fontSize: 28 * scale, color: T.muted, marginTop: 6 * scale, lineClamp: 2 }}>
          {stat.sub}
        </div>
      )}
    </div>
  );
}

function Backdrop({ cover }: { cover: string | null }) {
  return (
    <div style={flex({ position: "absolute", top: 0, left: 0, right: 0, bottom: 0 })}>
      {cover && (
        // eslint-disable-next-line @next/next/no-img-element -- Satori понимает только <img>
        <img
          src={cover}
          alt=""
          style={{ width: "100%", height: "100%", objectFit: "cover", opacity: 0.35 }}
        />
      )}
      <div
        style={{
          position: "absolute",
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          backgroundImage: `linear-gradient(180deg, rgba(9,9,11,0.55) 0%, rgba(9,9,11,0.85) 45%, ${T.background} 100%)`,
        }}
      />
    </div>
  );
}

function Avatar({ src, size }: { src: string | null; size: number }) {
  const style: CSSProperties = { width: size, height: size, borderRadius: size * 0.22 };
  if (!src) return <div style={{ ...style, background: T.panel }} />;
  // eslint-disable-next-line @next/next/no-img-element -- Satori понимает только <img>
  return <img src={src} alt="" width={size} height={size} style={style} />;
}

export function ShareCard({ data, locale, format, images, site }: ShareCardProps) {
  const dict = getDictionary(locale);
  const stats = cardStats(data, locale);
  const title = dict.slides.summary.title.replace(/\d{4}/, String(data.year));
  const name = data.user.username;

  if (format === "og") {
    const s = 0.62;
    return (
      <div
        style={flex({
          position: "relative",
          width: "100%",
          height: "100%",
          background: T.background,
          color: T.text,
          fontFamily: T.font,
        })}
      >
        <Backdrop cover={images.cover} />
        <div style={flex({ position: "relative", width: "100%", height: "100%", padding: 56 })}>
          <div
            style={flex({
              flexDirection: "column",
              width: "42%",
              justifyContent: "space-between",
              paddingRight: 32,
            })}
          >
            <div
              style={{
                fontSize: 26,
                color: T.accent,
                fontWeight: 800,
                letterSpacing: 2,
                textTransform: "uppercase",
              }}
            >
              {dict.brand.name}
            </div>
            <div style={flex({ flexDirection: "column" })}>
              <Avatar src={images.avatar} size={128} />
              <div style={{ fontSize: 48, fontWeight: 800, marginTop: 20 }}>{name}</div>
              <div style={{ fontSize: 40, fontWeight: 800, lineHeight: 1.1, marginTop: 8 }}>
                {title}
              </div>
            </div>
            <div style={{ fontSize: 22, color: T.muted }}>{site}</div>
          </div>
          <div
            style={flex({
              flexWrap: "wrap",
              width: "58%",
              alignContent: "center",
              justifyContent: "space-between",
            })}
          >
            {stats.slice(0, 6).map((st) => (
              <Panel key={st.id} stat={{ ...st, sub: undefined }} scale={s} />
            ))}
          </div>
        </div>
      </div>
    );
  }

  // Лучший скор во всю ширину: у него длинная подпись с названием карты.
  const best = stats.find((x) => x.id === "topPlay");
  const rest = stats.filter((x) => x.id !== "topPlay");

  return (
    <div
      style={flex({
        position: "relative",
        width: "100%",
        height: "100%",
        background: T.background,
        color: T.text,
        fontFamily: T.font,
      })}
    >
      <Backdrop cover={images.cover} />
      <div
        style={flex({
          position: "relative",
          flexDirection: "column",
          width: "100%",
          height: "100%",
          padding: 88,
        })}
      >
        <div
          style={{
            fontSize: 40,
            color: T.accent,
            fontWeight: 800,
            letterSpacing: 3,
            textTransform: "uppercase",
          }}
        >
          {dict.brand.name}
        </div>
        <div style={flex({ alignItems: "center", marginTop: 96 })}>
          <Avatar src={images.avatar} size={180} />
          <div style={{ fontSize: 72, fontWeight: 800, marginLeft: 40 }}>{name}</div>
        </div>
        <div
          style={{
            fontSize: 112,
            fontWeight: 800,
            lineHeight: 1.05,
            marginTop: 56,
            marginBottom: 64,
          }}
        >
          {title}
        </div>
        <div style={flex({ flexWrap: "wrap", justifyContent: "space-between" })}>
          {best && <Panel stat={best} scale={1} wide />}
          {rest.slice(0, 6).map((st) => (
            <Panel key={st.id} stat={st} scale={1} />
          ))}
        </div>
        <div
          style={flex({
            marginTop: "auto",
            justifyContent: "space-between",
            fontSize: 34,
            color: T.muted,
          })}
        >
          <div>{dict.brand.slogan}</div>
          <div>{site}</div>
        </div>
      </div>
    </div>
  );
}
