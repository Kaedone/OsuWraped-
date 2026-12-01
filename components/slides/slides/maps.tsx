import { count, fill, formatNumber } from "@/i18n";
import type { SlideProps } from "./types";
import { BigNumber, Headline, Lead, MapTitle, ReliabilityNote, SlideFrame } from "./ui";

export function MostPlayedSlide({ data, dict, locale, ui }: SlideProps) {
  const m = data.mostPlayed;
  if (!m) return null;
  const t = dict.slides.mostPlayed;
  return (
    <SlideFrame
      kicker={ui.labels.mostPlayed}
      background={m.map.coverUrl}
      footer={<ReliabilityNote reliability={m.reliability} dict={dict} />}
    >
      <MapTitle map={m.map} locale={locale} />
      <BigNumber unit="×">{formatNumber(m.count, locale)}</BigNumber>
      <Headline>
        {fill(t.title, { times: count(m.count, locale, dict.units.times) }, locale)}
      </Headline>
      <Lead>{t.body}</Lead>
    </SlideFrame>
  );
}

export function FavouritesSlide({ data, dict, locale, ui }: SlideProps) {
  const f = data.favourites;
  if (!f) return null;
  const t = dict.slides.favourites;
  return (
    <SlideFrame
      kicker={ui.labels.favourites}
      footer={<ReliabilityNote reliability={f.reliability} dict={dict} />}
    >
      {f.mapper && <Headline>{fill(t.title, { mapper: f.mapper.name }, locale)}</Headline>}
      {f.artist && <Lead>{fill(t.body, { artist: f.artist.name }, locale)}</Lead>}
    </SlideFrame>
  );
}
