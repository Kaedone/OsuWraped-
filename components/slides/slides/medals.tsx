import { count, fill, formatDate } from "@/i18n";
import { percentValue } from "../format";
import type { SlideProps } from "./types";
import { ComparisonLine, Headline, Lead, SlideFrame } from "./ui";

export function MedalsSlide({ data, dict, locale, ui }: SlideProps) {
  const m = data.medals;
  if (!m) return null;
  const t = dict.slides.medals;
  const rarest = m.rarest[0];
  return (
    <SlideFrame kicker={ui.labels.medals}>
      <Headline>
        {fill(t.title, { medals: count(m.countInYear, locale, dict.units.newMedals) }, locale)}
      </Headline>
      {rarest && (
        <Lead>
          {fill(
            t.body,
            { medal: rarest.name, r: percentValue(rarest.achievedPercent, locale) },
            locale,
          )}
        </Lead>
      )}
      {m.rarest.length > 0 && (
        <ul className="space-y-3">
          {m.rarest.map((x) => (
            <li key={x.id} className="flex items-center gap-3">
              <div
                aria-hidden
                className="size-14 shrink-0 bg-contain bg-center bg-no-repeat"
                style={{ backgroundImage: `url("${x.iconUrl}")` }}
              />
              <div>
                <p className="font-semibold">{x.name}</p>
                <p className="text-sm text-zinc-300">
                  {percentValue(x.achievedPercent, locale)}% · {formatDate(x.date, locale)}
                </p>
              </div>
            </li>
          ))}
        </ul>
      )}
      <ComparisonLine comparison={m.comparison} dict={dict} locale={locale} />
    </SlideFrame>
  );
}
