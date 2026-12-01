import { RULESETS, type MedalCatalog, type Ruleset } from "@/types/osu-api";
import medals from "@/data/medals.json";

/** Год итогов. Только 2026: в 2027 будет новый выпуск. */
export const WRAPPED_YEAR = 2026;

/** Режим по умолчанию (MVP: osu!standard). Остальные включаются параметром. */
export const DEFAULT_RULESET: Ruleset = "osu";

/** Режим из параметра запроса: неизвестное значение превращается в режим по умолчанию. */
export function parseRuleset(value: string | string[] | null | undefined): Ruleset {
  const raw = Array.isArray(value) ? value[0] : value;
  return (RULESETS as readonly string[]).includes(raw ?? "") ? (raw as Ruleset) : DEFAULT_RULESET;
}

export const medalCatalog = medals as MedalCatalog;
