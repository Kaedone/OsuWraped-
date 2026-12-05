import { count, fill, formatNumber } from "@/i18n";
import { fitSize, splitTemplate } from "../format";
import type { SlideProps } from "./types";
import { Cover, css, ReliabilityNote, rise, Slide, Slider } from "./ui";

export function MostPlayedSlide({ data, dict, locale, ui, onPause }: SlideProps) {
  const m = data.mostPlayed;
  if (!m) return null;
  const t = dict.slides.mostPlayed;
  const [before, after] = splitTemplate(t.title, "times");
  const word = count(m.count, locale, dict.units.times)
    .replace(formatNumber(m.count, locale), "")
    .trim();
  return (
    <Slide>
      <p className={`${css.k} ${rise()}`}>{ui.labels.mostPlayed}</p>
      <Cover url={m.map.coverUrl} />
      <p className={`${css.mid} ${rise(2)}`}>{m.map.title}</p>
      <p className={`${css.t} ${rise(2)}`} style={{ marginTop: "1cqw" }}>
        {m.map.artist} · [{m.map.version}]
      </p>
      <div className={css.bottom}>
        <div className={rise(3)}>
          <ReliabilityNote
            reliability={m.reliability}
            dict={dict}
            hint="all_time"
            onOpen={onPause}
            strong
            below
          />
        </div>
        <p className={`${css.k} ${rise(3)}`} style={{ marginTop: "3cqw" }}>
          {before}
        </p>
        <p className={`${css.big} ${rise(3)}`}>{formatNumber(m.count, locale)}</p>
        <p className={`${css.mid} ${rise(3)}`}>
          {word}
          {after}
        </p>
        <p className={`${css.t} ${rise(4)}`}>{t.body}</p>
      </div>
    </Slide>
  );
}

export function FavouritesSlide({ data, dict, locale, ui, onPause }: SlideProps) {
  const f = data.favourites;
  if (!f) return null;
  const t = dict.slides.favourites;
  const [before, after] = splitTemplate(t.title, "mapper");
  return (
    <Slide>
      <Slider
        shape={{ d: "M12 150 C30 124 52 156 70 128 C78 116 84 118 88 122", head: [88, 122] }}
      />
      {f.mapper ? (
        <>
          <p className={`${css.k} ${rise()}`}>{before}</p>
          <p
            className={`${css.big} ${css.bigWrap} ${rise(2)}`}
            style={{ fontSize: fitSize(f.mapper.name, 12) }}
          >
            {f.mapper.name}
            {after}
          </p>
        </>
      ) : (
        <p className={`${css.k} ${rise()}`}>{ui.labels.favourites}</p>
      )}
      {f.artist && (
        <p className={`${css.mid} ${rise(3)}`} style={{ marginTop: "6cqw" }}>
          {fill(t.body, { artist: f.artist.name }, locale)}
        </p>
      )}
      <div className={css.bottom}>
        <ReliabilityNote
          reliability={f.reliability}
          dict={dict}
          hint="favourites"
          onOpen={onPause}
        />
      </div>
    </Slide>
  );
}
