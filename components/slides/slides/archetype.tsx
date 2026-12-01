import { fill } from "@/i18n";
import { archetypeEntry, archetypeName } from "../archetype-name";
import type { SlideProps } from "./types";
import { Headline, Lead, ReliabilityNote, SlideFrame } from "./ui";

export function ArchetypeSlide({ data, dict, locale, ui }: SlideProps) {
  const a = data.archetype;
  if (!a) return null;
  const known = archetypeEntry(a.id, dict);
  return (
    <SlideFrame
      kicker={ui.labels.archetype}
      footer={<ReliabilityNote reliability={a.reliability} dict={dict} />}
    >
      <Headline>
        {fill(dict.slides.archetype.title, { archetype: archetypeName(a.id, dict) }, locale)}
      </Headline>
      {known && <Lead>{fill(dict.slides.archetype.body, { why: known.why }, locale)}</Lead>}
    </SlideFrame>
  );
}
