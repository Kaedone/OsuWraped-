import { count, fill, formatNumber } from "@/i18n";
import { monthShort, splitTemplate } from "../format";
import type { SlideProps } from "./types";
import {
  ComparisonLine,
  css,
  Dots,
  ReliabilityNote,
  rise,
  Scale,
  showComparison,
  Slide,
  Slider,
} from "./ui";

/** Плейкаунт по месяцам osu! общий для всех режимов: при доле режима < 90% подписываем. */
const mixedModes = (share: number) => share < 0.9;

export function PlaysSlide({ data, dict, locale, onPause }: SlideProps) {
  const p = data.plays;
  if (!p) return null;
  const t = dict.slides.plays;
  const up = p.changePercent != null && p.changePercent > 0;
  const [before, after] = splitTemplate(t.title, "maps");
  const word = count(p.total, locale, dict.units.maps)
    .replace(formatNumber(p.total, locale), "")
    .trim();
  const cmp = showComparison(p.comparison, dict, locale) ? p.comparison : null;
  return (
    <Slide>
      {!cmp && (
        <Slider
          shape={{ d: "M12 132 C30 106 52 140 70 114 C78 102 84 104 88 108", head: [88, 108] }}
        />
      )}
      <p className={`${css.k} ${rise()}`}>{before}</p>
      <p className={`${css.big} ${rise(2)}`} style={{ fontSize: "19cqw" }}>
        {formatNumber(p.total, locale)}
      </p>
      <p className={`${css.t} ${rise(2)}`}>
        {word}
        {after}
      </p>
      <p className={`${css.note2} ${rise(3)}`}>
        {up ? fill(t.body, { delta: p.changePercent! }, locale) : t.bodyDown}
      </p>
      {mixedModes(p.rulesetShare) && (
        <ReliabilityNote reliability="allModes" dict={dict} hint="allModes" onOpen={onPause} />
      )}
      {cmp ? <Dots percentile={cmp.percentile} /> : <div className={css.bottom} />}
      <ComparisonLine comparison={p.comparison} dict={dict} locale={locale} />
    </Slide>
  );
}

export function PeakMonthSlide({ data, dict, locale, ui, onPause }: SlideProps) {
  const p = data.plays;
  if (!p) return null;
  const t = dict.slides.peakMonth;
  const max = Math.max(...p.byMonth, 1);
  const peak = p.byMonth[p.peakMonth];
  const [, after] = splitTemplate(t.title, "month");
  return (
    <Slide>
      <Slider shape={{ d: "M88 112 C72 88 48 118 32 94 C26 86 20 86 12 90", head: [12, 90] }} />
      <p className={`${css.k} ${rise()}`}>{ui.labels.peakMonth}</p>
      <p className={`${css.big} ${rise(2)}`} style={{ fontSize: "15cqw" }}>
        {dict.months[p.peakMonth]}
      </p>
      <p className={`${css.mid} ${rise(2)}`}>{after}</p>
      <p className={`${css.note2} ${rise(3)}`}>
        {fill(t.body, { maps: count(peak, locale, dict.units.maps) }, locale)}
        {p.currentMonthPartial && p.peakMonth === 11 ? ` ${ui.decemberPartial}` : ""}
      </p>
      {mixedModes(p.rulesetShare) && (
        <ReliabilityNote reliability="allModes" dict={dict} hint="allModes" onOpen={onPause} />
      )}
      <div className={`${css.months} ${rise(3)}`} role="img" aria-label={ui.labels.peakMonth}>
        {p.byMonth.map((v, m) => (
          <div key={m}>
            <div>
              <i
                className={m === p.peakMonth ? css.peak : undefined}
                style={{ height: `${Math.max((v / max) * 100, v > 0 ? 4 : 0)}%` }}
              />
            </div>
            <span>{monthShort(m, locale).slice(0, 1).toUpperCase()}</span>
          </div>
        ))}
      </div>
    </Slide>
  );
}

export function HoursSlide({ data, dict, locale, ui }: SlideProps) {
  const h = data.hours;
  if (!h) return null;
  const t = dict.slides.hours;
  const days = Math.floor(h.value / 24);
  const [before, after] = splitTemplate(t.title, "hours");
  const word = count(h.value, locale, dict.units.hours)
    .replace(formatNumber(h.value, locale), "")
    .trim();
  const cmp = showComparison(h.comparison, dict, locale) ? h.comparison : null;
  return (
    <Slide>
      <Slider shape={{ d: "M12 116 C14 82 40 124 56 96 C66 78 74 82 86 86", head: [86, 86] }} />
      <p className={`${css.k} ${rise()}`}>{before}</p>
      <p className={`${css.big} ${rise(2)}`}>{formatNumber(h.value, locale)}</p>
      <p className={`${css.mid} ${rise(2)}`}>
        {word} {after}
      </p>
      {days >= 1 && (
        <p className={`${css.t} ${rise(3)}`}>
          {fill(t.body, { days: count(days, locale, dict.units.days) }, locale)}
        </p>
      )}
      {cmp ? (
        <Scale percentile={cmp.percentile} label={ui.youAreHere} />
      ) : (
        <div className={css.bottom} />
      )}
      <ComparisonLine comparison={h.comparison} dict={dict} locale={locale} />
    </Slide>
  );
}
