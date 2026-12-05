import { capitalize } from "../format";
import { fitFont, initials, NAME_WIDTH, statFont, summaryStats } from "../summary-stats";
import { ShareButtons } from "./share-button";
import type { SlideProps } from "./types";
import { fill } from "@/i18n";
import { Avatar, css, Mark, PlayLinks, rise, Slide, Slider } from "./ui";

/**
 * Итог: та же карточка, что уходит картинкой 1080×1920 (components/card), плюс кнопки.
 */
export function SummarySlide({ data, dict, locale, ui, onRestart, cardUrl }: SlideProps) {
  const { user } = data;
  const stats = summaryStats(data, locale);
  const restart = onRestart && (
    <button type="button" onClick={onRestart} className={css.b}>
      {ui.restart}
    </button>
  );
  return (
    <Slide>
      <div className={`${css.card} ${rise()}`}>
        <div className={css.hd}>
          <Avatar url={user.avatarUrl} fallback={initials(user.username)} />
          <div>
            <b style={{ fontSize: `${fitFont(user.username, 5.4, NAME_WIDTH, 3.6)}cqw` }}>
              {user.username}
            </b>
            <small>{dict.brand.tagline}</small>
          </div>
        </div>
        <div className={css.grid}>
          {stats.map((st) => (
            <div key={st.id} className={st.wide ? css.wide : undefined}>
              <span>{st.label}</span>
              <b
                className={st.small ? css.sm : undefined}
                style={st.wide ? undefined : { fontSize: `${statFont(st)}cqw` }}
              >
                {st.id === "archetype" ? capitalize(st.value) : st.value}
              </b>
            </div>
          ))}
        </div>
        {/* Слайдер в свободном месте между цифрами и подвалом, как на карточке-картинке. */}
        <div className={css.tail} aria-hidden>
          <Slider
            viewBox={{ w: 100, h: 34 }}
            r={7.4}
            shape={{ d: "M8 25 C24 9 46 31 64 15 C74 7 82 9 90 13", head: [90, 13] }}
          />
        </div>
        {data.isShortVersion && (
          <p className={css.t} style={{ padding: "0 5cqw" }}>
            {dict.slides.short.title} {dict.slides.short.body}
          </p>
        )}
        <div className={css.ft}>
          <Mark />
          <b>{dict.brand.name}</b>
        </div>
      </div>
      {cardUrl ? (
        <ShareButtons
          cardUrl={cardUrl}
          locale={locale}
          dict={dict}
          year={data.year}
          classes={{ row: `${css.btns} ${rise(2)}`, primary: css.a, secondary: css.b }}
          extra={restart}
        />
      ) : (
        restart && <div className={`${css.btns} ${rise(2)}`}>{restart}</div>
      )}
      {data.topPlays && (
        <PlayLinks
          step={3}
          compact
          beatmapId={data.topPlays.best.map.beatmapId}
          label={fill(ui.playTopAgain, { title: data.topPlays.best.map.title }, locale)}
        />
      )}
    </Slide>
  );
}
