/**
 * Архетипы (слайд 12): конфиг на режим. id уходит в WrappedData, название и
 * описание лежат в словаре i18n под ключом `archetype.<id>`.
 *
 * Как выбираем: для каждого архетипа `score(traits)` возвращает силу совпадения,
 * где 1 = ровно на пороге. Побеждает максимальный score ≥ 1; если таких нет,
 * берётся `fallback` режима. Порядок в списке решает ничьи.
 */

import type { ApiScore, Ruleset } from "@/types/osu-api";
import type { WrappedData } from "@/types/wrapped";
import { groupMods, speedMultiplier } from "./mods";
import { round, sum } from "./util";

/** Признаки игрока по скорам года из топ-200 и плейкаунту. */
export interface ArchetypeTraits {
  scoreCount: number;
  /** BPM с учётом DT/HT. */
  avgBpm: number;
  /** Длина карт в секундах с учётом скорости. */
  avgLength: number;
  avgStars: number;
  avgAccuracy: number; // 0..1
  avgAr: number;
  dtShare: number;
  hrShare: number;
  hdShare: number;
  nmShare: number;
  flShare: number;
  /** Игр за год (все режимы вместе, как в plays.total). */
  playsYear: number;
  /** Доля самого активного месяца в годовом плейкаунте. */
  peakMonthShare: number;
}

export type TraitKey = keyof ArchetypeTraits;

export interface ArchetypeDef {
  id: string;
  score: (t: ArchetypeTraits) => number;
  /** Какие признаки показать подписью на слайде. */
  show: TraitKey[];
}

export interface ArchetypeConfig {
  /** Минимум скоров года, чтобы вообще считать архетип. */
  minScores: number;
  archetypes: ArchetypeDef[];
  fallback: ArchetypeDef;
}

const ratio = (value: number, threshold: number) => (threshold > 0 ? value / threshold : 0);
/** «Чем меньше, тем сильнее»: 1 на пороге, больше при значении ниже порога. */
const inverse = (value: number, threshold: number) => (value > 0 ? threshold / value : 0);

const allRounder: ArchetypeDef = {
  id: "all-rounder",
  score: () => 1,
  show: ["avgStars", "avgAccuracy"],
};

/** Общие архетипы, не зависящие от механики режима. */
const common: ArchetypeDef[] = [
  { id: "grinder", score: (t) => ratio(t.playsYear, 15000), show: ["playsYear"] },
  { id: "marathoner", score: (t) => ratio(t.avgLength, 300), show: ["avgLength"] },
  { id: "perfectionist", score: (t) => ratio(t.avgAccuracy, 0.99) ** 20, show: ["avgAccuracy"] },
  { id: "binge-player", score: (t) => ratio(t.peakMonthShare, 0.3), show: ["peakMonthShare"] },
];

export const ARCHETYPES: Record<Ruleset, ArchetypeConfig> = {
  osu: {
    minScores: 3,
    archetypes: [
      {
        id: "speed-demon",
        score: (t) => Math.max(ratio(t.dtShare, 0.5), ratio(t.avgBpm, 230)),
        show: ["dtShare", "avgBpm"],
      },
      { id: "flashlight-hero", score: (t) => ratio(t.flShare, 0.2), show: ["flShare"] },
      { id: "precision-player", score: (t) => ratio(t.hrShare, 0.4), show: ["hrShare", "avgAr"] },
      { id: "hidden-master", score: (t) => ratio(t.hdShare, 0.8), show: ["hdShare"] },
      { id: "purist", score: (t) => ratio(t.nmShare, 0.8), show: ["nmShare"] },
      { id: "star-chaser", score: (t) => ratio(t.avgStars, 7), show: ["avgStars"] },
      ...common,
      { id: "chill-reader", score: (t) => inverse(t.avgBpm, 160), show: ["avgBpm"] },
    ],
    fallback: allRounder,
  },
  // Режимы вне MVP: пока только общие архетипы, свои добавятся вместе с режимом.
  taiko: { minScores: 3, archetypes: [...common], fallback: allRounder },
  fruits: { minScores: 3, archetypes: [...common], fallback: allRounder },
  mania: { minScores: 3, archetypes: [...common], fallback: allRounder },
};

export function archetypeTraits(scoresOfYear: ApiScore[], byMonth: number[]): ArchetypeTraits {
  const n = scoresOfYear.length;
  const avg = (f: (s: ApiScore) => number) => (n ? sum(scoresOfYear.map(f)) / n : 0);
  const share = (mod: string) =>
    n ? scoresOfYear.filter((s) => groupMods(s.mods).includes(mod)).length / n : 0;
  const playsYear = sum(byMonth);
  return {
    scoreCount: n,
    avgBpm: avg((s) => (s.beatmap.bpm ?? 0) * speedMultiplier(s.mods)),
    avgLength: avg(
      (s) => (s.beatmap.hit_length ?? s.beatmap.total_length) / speedMultiplier(s.mods),
    ),
    avgStars: avg((s) => s.beatmap.difficulty_rating),
    avgAccuracy: avg((s) => s.accuracy),
    avgAr: avg((s) => s.beatmap.ar ?? 0),
    dtShare: share("DT"),
    hrShare: share("HR"),
    hdShare: share("HD"),
    nmShare: n ? scoresOfYear.filter((s) => groupMods(s.mods).length === 0).length / n : 0,
    flShare: share("FL"),
    playsYear,
    peakMonthShare: playsYear > 0 ? Math.max(...byMonth) / playsYear : 0,
  };
}

/** Сколько знаков оставлять в подписи: доли и точность до 0.01/0.0001, остальное до целого/десятых. */
const TRAIT_DIGITS: Partial<Record<TraitKey, number>> = {
  avgAccuracy: 4,
  avgStars: 2,
  avgAr: 1,
  dtShare: 2,
  hrShare: 2,
  hdShare: 2,
  nmShare: 2,
  flShare: 2,
  peakMonthShare: 2,
};

export function pickArchetype(
  ruleset: Ruleset,
  traits: ArchetypeTraits,
): NonNullable<WrappedData["archetype"]> | null {
  const cfg = ARCHETYPES[ruleset];
  if (traits.scoreCount < cfg.minScores) return null;
  let best: { def: ArchetypeDef; score: number } | null = null;
  for (const def of cfg.archetypes) {
    const score = def.score(traits);
    if (Number.isFinite(score) && score >= 1 && (!best || score > best.score))
      best = { def, score };
  }
  const def = best?.def ?? cfg.fallback;
  return {
    id: def.id,
    traits: def.show.map((key) => ({ key, value: round(traits[key], TRAIT_DIGITS[key] ?? 0) })),
    reliability: "estimate",
  };
}
