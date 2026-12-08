import { fill, formatDate, formatNumber } from "@/i18n";
import type { CSSProperties } from "react";
import { accuracyValue, splitMods, splitTemplate } from "../format";
import { ModBadge } from "./mod-badge";
import type { SlideProps } from "./types";
import { ComparisonLine, Cover, css, PlayLinks, rise, Slide, Slider } from "./ui";

export function TopPlaySlide({ data, dict, locale, ui }: SlideProps) {
  const t = data.topPlays;
  if (!t) return null;
  const b = t.best;
  return (
    <Slide>
      <p className={`${css.k} ${rise()}`}>{dict.slides.topPlay.title}</p>
      <Cover url={b.map.coverUrl} />
      <p className={`${css.mid} ${rise(2)}`}>{b.map.title}</p>
      <p className={`${css.t} ${rise(2)}`} style={{ marginTop: "1cqw" }}>
        {b.map.artist} · [{b.map.version}] · {formatDate(b.date, locale)}
      </p>
      <p className={`${css.big} ${rise(3)}`} style={{ fontSize: "20cqw", marginTop: "5cqw" }}>
        {formatNumber(b.pp, locale)}pp
      </p>
      <div className={`${css.stk} ${css.bottom} ${rise(4)}`}>
        {b.mods.length > 0 ? (
          b.mods.map((m) => <span key={m}>{m}</span>)
        ) : (
          <span>{dict.slides.noMods}</span>
        )}
        <em>
          {b.rank} · {accuracyValue(b.accuracy, locale)}% · {formatNumber(b.maxCombo, locale)}x
          {b.isPerfectCombo ? " FC" : ""}
        </em>
      </div>
      <PlayLinks beatmapId={b.map.beatmapId} label={ui.playAgain} clientLabel={ui.openInOsu} />
    </Slide>
  );
}

export function NewTopPlaysSlide({ data, dict, locale }: SlideProps) {
  const t = data.topPlays;
  if (!t) return null;
  const s = dict.slides.newTopPlays;
  const [before, after] = splitTemplate(s.title, "n");
  return (
    <Slide>
      <Slider
        shape={{ d: "M88 140 C70 116 48 146 30 120 C22 108 16 110 12 114", head: [12, 114] }}
      />
      {before && <p className={`${css.k} ${rise()}`}>{before}</p>}
      <p className={`${css.big} ${rise(2)}`} style={{ fontSize: "34cqw" }}>
        {formatNumber(t.newInTop100, locale)}
      </p>
      <p className={`${css.mid} ${rise(2)}`}>{after}</p>
      <p className={`${css.note2} ${rise(3)}`}>{s.body}</p>
      <div className={css.bottom} />
      <ComparisonLine comparison={t.comparison} dict={dict} locale={locale} />
    </Slide>
  );
}

export function ModsSlide({ data, dict, locale }: SlideProps) {
  const t = data.topPlays;
  if (!t || t.favouriteMods.length === 0) return null;
  const mods = t.favouriteMods.slice(0, 4);
  const name = (combo: string) => splitMods(combo).join("+") || dict.slides.noMods;
  const top = mods[0];
  const topMods = splitMods(top.combo);
  return (
    <Slide>
      <div
        className={`${css.mods} ${rise()}`}
        data-n={Math.min(topMods.length, 4)}
        style={{ marginTop: "2cqw" }}
      >
        {(topMods.length ? topMods : ["NM"]).map((m) => (
          <ModBadge key={m} mod={m} label={m === "NM" ? dict.slides.noMods : undefined} />
        ))}
      </div>
      <p className={`${css.mid} ${rise(2)}`} style={{ marginTop: "6cqw" }}>
        {fill(
          dict.slides.mods.title,
          { mods: name(top.combo), p: Math.round(top.share * 100) },
          locale,
        )}
      </p>
      <p className={`${css.t} ${rise(3)}`}>{dict.slides.mods.body}</p>
      <div className={css.stats}>
        {mods.map((m, k) => (
          <div key={m.combo} style={{ "--k": k } as CSSProperties}>
            <span className={css.modRow} aria-label={name(m.combo)}>
              {(splitMods(m.combo).length ? splitMods(m.combo) : ["NM"]).map((x) => (
                <ModBadge
                  key={x}
                  mod={x}
                  size="sm"
                  label={x === "NM" ? dict.slides.noMods : undefined}
                />
              ))}
            </span>
            <i>
              <b style={{ width: `${m.share * 100}%` }} />
            </i>
            <span>{formatNumber(m.share * 100, locale)}%</span>
          </div>
        ))}
      </div>
    </Slide>
  );
}
