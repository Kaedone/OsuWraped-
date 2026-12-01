import type { CSSProperties } from "react";
import { count, fill, formatDate, formatNumber } from "@/i18n";
import { capitalize, percentValue, splitTemplate } from "../format";
import type { SlideProps } from "./types";
import { ComparisonLine, css, rise, Slide } from "./ui";

export function MedalsSlide({ data, dict, locale }: SlideProps) {
  const m = data.medals;
  if (!m) return null;
  const t = dict.slides.medals;
  const [before, after] = splitTemplate(t.title, "medals");
  const word = count(m.countInYear, locale, dict.units.newMedals)
    .replace(formatNumber(m.countInYear, locale), "")
    .trim();
  const rarest = m.rarest[0];
  return (
    <Slide>
      <p className={`${css.k} ${rise()}`}>
        {capitalize(`${before} ${word} ${after}`.trim().replace(/\.$/, ""))}
      </p>
      <p className={`${css.big} ${rise(2)}`} style={{ fontSize: "34cqw" }}>
        {formatNumber(m.countInYear, locale)}
      </p>
      {rarest && (
        <p className={`${css.t} ${rise(3)}`}>
          {fill(
            t.body,
            { medal: rarest.name, r: percentValue(rarest.achievedPercent, locale) },
            locale,
          )}
        </p>
      )}
      {m.rarest.length > 0 && (
        <div className={css.lb}>
          {m.rarest.map((x, k) => (
            <div key={x.id} style={{ "--k": k } as CSSProperties}>
              {/* eslint-disable-next-line @next/next/no-img-element -- иконки медалей с CDN osu! */}
              <img src={x.iconUrl} alt="" />
              <span style={{ flex: 1, font: "inherit", whiteSpace: "normal" }}>
                {x.name}
                <br />
                <small style={{ opacity: 0.7 }}>{formatDate(x.date, locale)}</small>
              </span>
              <span>{percentValue(x.achievedPercent, locale)}%</span>
            </div>
          ))}
        </div>
      )}
      <ComparisonLine comparison={m.comparison} dict={dict} locale={locale} />
    </Slide>
  );
}
