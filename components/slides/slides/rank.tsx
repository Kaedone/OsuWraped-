import { count, fill } from "@/i18n";
import { percentValue } from "../format";
import type { SlideProps } from "./types";
import { Headline, Lead, ReliabilityNote, SlideFrame } from "./ui";

/** Линия ранга за 90 дней. Меньше ранг = выше точка; 0 = дни без ранга, пропускаем. */
function RankLine({ history, label }: { history: number[]; label: string }) {
  const pts = history.map((r, i) => [i, r] as const).filter(([, r]) => r > 0);
  if (pts.length < 2) return null;
  const ranks = pts.map(([, r]) => r);
  const lo = Math.min(...ranks);
  const span = Math.max(...ranks) - lo || 1;
  const w = 300;
  const h = 100;
  const d = pts
    .map(([i, r], k) => {
      const x = (i / (history.length - 1)) * w;
      const y = ((r - lo) / span) * (h - 8) + 4;
      return `${k ? "L" : "M"}${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(" ");
  return (
    <svg viewBox={`0 0 ${w} ${h}`} className="h-28 w-full" role="img" aria-label={label}>
      <path d={d} fill="none" stroke="currentColor" strokeWidth="3" className="text-pink-400" />
    </svg>
  );
}

export function RankSlide({ data, dict, locale, ui }: SlideProps) {
  const r = data.rank;
  if (!r) return null;
  const t = dict.slides.rank;
  const lines: string[] = [];
  if (r.change90 != null && r.change90 < 0)
    lines.push(fill(t.body, { spots: count(-r.change90, locale, dict.units.spots) }, locale));
  // Пик ранга за всё время поставлен в этом году = новый личный рекорд.
  // Если за 90 дней ранг упал, говорим про пик мягче.
  if (r.peak?.inYear)
    lines.push(fill((r.change90 ?? 0) > 0 ? t.bodyDown : t.peak, { peak: r.peak.rank }, locale));
  return (
    <SlideFrame
      kicker={ui.labels.rank}
      footer={<ReliabilityNote reliability={r.reliability} dict={dict} />}
    >
      {r.current != null && <Headline>{fill(t.title, { rank: r.current }, locale)}</Headline>}
      {r.topPercent != null && (
        <Lead>
          {fill(
            t.topAll,
            { y: percentValue(r.topPercent, locale), mode: dict.rulesets[data.ruleset] },
            locale,
          )}
        </Lead>
      )}
      <RankLine history={r.history90} label={dict.reliability.last_90_days} />
      {lines.map((l) => (
        <p key={l} className="text-lg text-zinc-200">
          {l}
        </p>
      ))}
    </SlideFrame>
  );
}
