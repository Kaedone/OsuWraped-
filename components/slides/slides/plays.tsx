import { count, fill, formatNumber } from "@/i18n";
import { monthShort } from "../format";
import type { SlideProps } from "./types";
import { BigNumber, ComparisonLine, Headline, Lead, ReliabilityNote, SlideFrame } from "./ui";

/** Плейкаунт по месяцам osu! общий для всех режимов: при доле режима < 90% подписываем. */
const mixedModes = (share: number) => share < 0.9;

export function PlaysSlide({ data, dict, locale, ui }: SlideProps) {
  const p = data.plays;
  if (!p) return null;
  const t = dict.slides.plays;
  const up = p.changePercent != null && p.changePercent > 0;
  return (
    <SlideFrame
      kicker={ui.labels.plays}
      footer={mixedModes(p.rulesetShare) && <ReliabilityNote reliability="allModes" dict={dict} />}
    >
      <BigNumber>{formatNumber(p.total, locale)}</BigNumber>
      <Headline>
        {fill(t.title, { maps: count(p.total, locale, dict.units.maps) }, locale)}
      </Headline>
      <Lead>{up ? fill(t.body, { delta: p.changePercent! }, locale) : t.bodyDown}</Lead>
      <ComparisonLine comparison={p.comparison} dict={dict} locale={locale} />
    </SlideFrame>
  );
}

export function PeakMonthSlide({ data, dict, locale, ui }: SlideProps) {
  const p = data.plays;
  if (!p) return null;
  const t = dict.slides.peakMonth;
  const max = Math.max(...p.byMonth, 1);
  const peak = p.byMonth[p.peakMonth];
  return (
    <SlideFrame
      kicker={ui.labels.peakMonth}
      footer={
        <div className="flex flex-wrap items-center gap-2">
          {mixedModes(p.rulesetShare) && <ReliabilityNote reliability="allModes" dict={dict} />}
          {p.currentMonthPartial && p.peakMonth === 11 && <span>{ui.decemberPartial}</span>}
        </div>
      }
    >
      <Headline>{fill(t.title, { month: dict.months[p.peakMonth] }, locale)}</Headline>
      <Lead>{fill(t.body, { maps: count(peak, locale, dict.units.maps) }, locale)}</Lead>
      <div className="flex h-40 gap-1" role="img" aria-label={ui.labels.peakMonth}>
        {p.byMonth.map((v, m) => (
          <div key={m} className="flex h-full flex-1 flex-col items-center gap-1">
            <div className="flex w-full flex-1 items-end">
              <div
                className={`w-full rounded-t ${m === p.peakMonth ? "bg-pink-400" : "bg-white/25"}`}
                style={{ height: `${Math.max((v / max) * 100, v > 0 ? 3 : 0)}%` }}
              />
            </div>
            <span className="text-[10px] text-zinc-400">{monthShort(m, locale)}</span>
          </div>
        ))}
      </div>
    </SlideFrame>
  );
}

export function HoursSlide({ data, dict, locale, ui }: SlideProps) {
  const h = data.hours;
  if (!h) return null;
  const t = dict.slides.hours;
  const days = Math.floor(h.value / 24);
  return (
    <SlideFrame
      kicker={ui.labels.hours}
      footer={<ReliabilityNote reliability={h.reliability} dict={dict} />}
    >
      <BigNumber>≈ {formatNumber(h.value, locale)}</BigNumber>
      <Headline>
        {fill(t.title, { hours: count(h.value, locale, dict.units.hours) }, locale)}
      </Headline>
      {days >= 1 && (
        <Lead>{fill(t.body, { days: count(days, locale, dict.units.days) }, locale)}</Lead>
      )}
      <ComparisonLine comparison={h.comparison} dict={dict} locale={locale} />
    </SlideFrame>
  );
}
