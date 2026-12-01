import { fill, type Dictionary } from "@/i18n";
import type { SlideProps } from "./types";
import { Headline, Lead, ReliabilityNote, SlideFrame } from "./ui";

/** Название архетипа из словаря; неизвестный id показываем как есть, чтобы пропуск был виден. */
export function archetypeName(id: string, dict: Dictionary): string {
  const a = (dict.archetypes as Record<string, { name: string; why: string }>)[id];
  return a?.name ?? id;
}

export function ArchetypeSlide({ data, dict, locale, ui }: SlideProps) {
  const a = data.archetype;
  if (!a) return null;
  const known = (dict.archetypes as Record<string, { name: string; why: string }>)[a.id];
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
