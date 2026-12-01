import type { Dictionary } from "@/i18n";

type Entry = { name: string; why: string };

/** Архетип из словаря по id конфига (T4) или null, если такого id в словаре нет. */
export function archetypeEntry(id: string, dict: Dictionary): Entry | null {
  return (dict.archetypes as Record<string, Entry>)[id] ?? null;
}

/** Название архетипа; неизвестный id показываем как есть, чтобы пропуск был виден. */
export function archetypeName(id: string, dict: Dictionary): string {
  return archetypeEntry(id, dict)?.name ?? id;
}
