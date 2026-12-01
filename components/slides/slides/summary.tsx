import type { ReactNode } from "react";
import { formatNumber } from "@/i18n";
import { accuracyValue } from "../format";
import { archetypeName } from "../archetype-name";
import { ShareButton } from "./share-button";
import type { SlideProps } from "./types";
import { Avatar, Headline, Lead, SlideFrame } from "./ui";

function Stat({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="rounded-xl bg-white/5 p-3">
      <p className="text-xs text-zinc-400">{label}</p>
      <p className="text-xl leading-tight font-bold break-words tabular-nums">{children}</p>
    </div>
  );
}

export function SummarySlide({ data, dict, locale, ui, onRestart, cardUrl }: SlideProps) {
  const { user, plays, hours, topPlays, rank, medals, archetype } = data;
  const s = ui.stats;
  return (
    <SlideFrame kicker={ui.labels.summary}>
      <div className="flex items-center gap-3">
        <Avatar url={user.avatarUrl} size={56} />
        <p className="truncate text-2xl font-bold">{user.username}</p>
      </div>
      <Headline>{dict.slides.summary.title}</Headline>
      <div className="grid grid-cols-2 gap-2">
        {plays && <Stat label={s.plays}>{formatNumber(plays.total, locale)}</Stat>}
        {hours && <Stat label={s.hours}>≈ {formatNumber(hours.value, locale)}</Stat>}
        {plays && plays.total > 0 && !data.isShortVersion && (
          <Stat label={s.peakMonth}>{dict.months[plays.peakMonth]}</Stat>
        )}
        {topPlays && <Stat label={s.topPlay}>{formatNumber(topPlays.best.pp, locale)}pp</Stat>}
        {rank?.current != null && <Stat label={s.rank}>#{formatNumber(rank.current, locale)}</Stat>}
        {medals && <Stat label={s.medals}>{formatNumber(medals.countInYear, locale)}</Stat>}
        {archetype && <Stat label={s.archetype}>{archetypeName(archetype.id, dict)}</Stat>}
        {!rank && data.extras.accuracy > 0 && (
          <Stat label={s.accuracy}>{accuracyValue(data.extras.accuracy, locale)}%</Stat>
        )}
      </div>
      {data.isShortVersion && (
        <Lead>
          {dict.slides.short.title} {dict.slides.short.body}
        </Lead>
      )}
      {cardUrl && <ShareButton cardUrl={cardUrl} locale={locale} dict={dict} year={data.year} />}
      {onRestart && (
        <button
          type="button"
          onClick={onRestart}
          className="self-start rounded-full bg-white/10 px-5 py-2 font-semibold hover:bg-white/20"
        >
          {ui.restart}
        </button>
      )}
    </SlideFrame>
  );
}
