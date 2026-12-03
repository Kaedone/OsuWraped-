import { count, fill, formatNumber } from "@/i18n";
import { fitSize, percentValue, splitTemplate } from "../format";
import { rankSlider } from "../slider";
import type { SlideProps } from "./types";
import { css, rise, Slide, Slider } from "./ui";

export function RankSlide({ data, dict, locale, ui }: SlideProps) {
  const r = data.rank;
  if (!r) return null;
  const t = dict.slides.rank;
  const lines: string[] = [];
  if (r.current != null) lines.push(fill(t.title, { rank: r.current }, locale));
  if (r.change90 != null && r.change90 < 0)
    lines.push(fill(t.body, { spots: count(-r.change90, locale, dict.units.spots) }, locale));
  // Пик ранга за всё время поставлен в этом году = новый личный рекорд.
  // Если за 90 дней ранг упал, говорим про пик мягче.
  if (r.peak?.inYear)
    lines.push(fill((r.change90 ?? 0) > 0 ? t.bodyDown : t.peak, { peak: r.peak.rank }, locale));
  const graph = rankSlider(r.history90);
  const mode = dict.rulesets[data.ruleset];
  const [before, after] = splitTemplate(t.topAll, "y", (s) => s.replace("{mode}", mode));
  const big =
    r.topPercent != null
      ? percentValue(r.topPercent, locale) + (after.startsWith("%") ? "%" : "")
      : "";
  return (
    <Slide>
      {graph && <Slider shape={graph} />}
      {r.topPercent != null ? (
        <>
          <p className={`${css.k} ${rise()}`}>{before.replace(/[-‐]$/, "")}</p>
          <p className={`${css.big} ${rise(2)}`} style={{ fontSize: fitSize(big, 34) }}>
            {big}
          </p>
          <p className={`${css.mid} ${rise(2)}`} style={{ fontSize: "6.2cqw" }}>
            {after.replace(/^%\s*/, "")}
          </p>
        </>
      ) : (
        r.current != null && (
          <p className={`${css.big} ${rise(2)}`} style={{ fontSize: "17cqw" }}>
            #{formatNumber(r.current, locale)}
          </p>
        )
      )}
      <p className={`${css.t} ${rise(3)}`}>{lines.join(" ")}</p>
      {graph && (
        <p className={`${css.k} ${rise(4)}`} style={{ marginTop: "auto", opacity: "var(--soft)" }}>
          {ui.rankLine}
        </p>
      )}
    </Slide>
  );
}
