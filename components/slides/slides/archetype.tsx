import { fill } from "@/i18n";
import { archetypeEntry, archetypeName } from "../archetype-name";
import { capitalize } from "../format";
import type { SlideProps } from "./types";
import { css, ReliabilityNote, rise, Slide, Slider } from "./ui";

export function ArchetypeSlide({ data, dict, locale, ui, onPause }: SlideProps) {
  const a = data.archetype;
  if (!a) return null;
  const known = archetypeEntry(a.id, dict);
  return (
    <Slide>
      <Slider shape={{ d: "M10 128 C30 106 54 140 74 120", head: [74, 120] }} />
      <p className={`${css.k} ${rise()}`}>{ui.labels.archetype}</p>
      <p className={`${css.big} ${css.bigWrap} ${rise(2)}`} style={{ fontSize: "10cqw" }}>
        {capitalize(
          fill(
            dict.slides.archetype.title,
            { archetype: capitalize(archetypeName(a.id, dict)) },
            locale,
          ).replace(/\.$/, ""),
        )}
      </p>
      {known && (
        <p className={`${css.t} ${rise(3)}`}>
          {fill(dict.slides.archetype.body, { why: known.why }, locale)}
        </p>
      )}
      <div className={css.bottom}>
        <ReliabilityNote
          reliability={a.reliability}
          dict={dict}
          hint="archetype"
          onOpen={onPause}
        />
      </div>
    </Slide>
  );
}
