import { fill, formatDate, formatNumber } from "@/i18n";
import { accuracyValue, splitMods } from "../format";
import type { SlideProps } from "./types";
import { BigNumber, ComparisonLine, Headline, Lead, MapTitle, Pill, SlideFrame } from "./ui";

export function TopPlaySlide({ data, dict, locale, ui }: SlideProps) {
  const t = data.topPlays;
  if (!t) return null;
  const b = t.best;
  const mods = b.mods.length ? b.mods.join("") : dict.slides.noMods;
  return (
    <SlideFrame kicker={ui.labels.topPlay} background={b.map.coverUrl}>
      <Headline>{dict.slides.topPlay.title}</Headline>
      <MapTitle map={b.map} locale={locale} />
      <BigNumber unit="pp">{formatNumber(b.pp, locale)}</BigNumber>
      <div className="flex flex-wrap gap-2">
        <Pill>{b.rank}</Pill>
        <Pill>{accuracyValue(b.accuracy, locale)}%</Pill>
        <Pill>
          {formatNumber(b.maxCombo, locale)}x{b.isPerfectCombo ? " FC" : ""}
        </Pill>
        <Pill>{b.mods.length ? `+${mods}` : mods}</Pill>
      </div>
      <p className="text-zinc-300">{formatDate(b.date, locale)}</p>
    </SlideFrame>
  );
}

export function NewTopPlaysSlide({ data, dict, locale, ui }: SlideProps) {
  const t = data.topPlays;
  if (!t) return null;
  const s = dict.slides.newTopPlays;
  return (
    <SlideFrame kicker={ui.labels.newTopPlays}>
      <BigNumber unit="/ 100">{formatNumber(t.newInTop100, locale)}</BigNumber>
      <Headline>{fill(s.title, { n: t.newInTop100 }, locale)}</Headline>
      <Lead>{s.body}</Lead>
      <ComparisonLine comparison={t.comparison} dict={dict} locale={locale} />
    </SlideFrame>
  );
}

export function ModsSlide({ data, dict, locale, ui }: SlideProps) {
  const t = data.topPlays;
  if (!t || t.favouriteMods.length === 0) return null;
  const mods = t.favouriteMods.slice(0, 5);
  const name = (combo: string) => splitMods(combo).join(" + ") || dict.slides.noMods;
  const top = mods[0];
  return (
    <SlideFrame kicker={ui.labels.mods}>
      <Headline>
        {fill(
          dict.slides.mods.title,
          { mods: name(top.combo), p: Math.round(top.share * 100) },
          locale,
        )}
      </Headline>
      <Lead>{dict.slides.mods.body}</Lead>
      <ul className="space-y-3">
        {mods.map((m) => (
          <li key={m.combo} className="space-y-1">
            <div className="flex justify-between text-lg">
              <span className="font-semibold">{name(m.combo)}</span>
              <span className="text-zinc-300 tabular-nums">
                {formatNumber(m.share * 100, locale)}%
              </span>
            </div>
            <div className="h-2 rounded-full bg-white/10">
              <div
                className="h-2 rounded-full bg-pink-400"
                style={{ width: `${m.share * 100}%` }}
              />
            </div>
          </li>
        ))}
      </ul>
    </SlideFrame>
  );
}
