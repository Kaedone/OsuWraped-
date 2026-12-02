import { fill, formatNumber, type Dictionary, type Locale } from "@/i18n";
import type { WrappedData } from "@/types";

/** Ранг-цель: ближайшая круглая отметка выше (одна значащая цифра, строго меньше ранга). */
export function rankGoal(rank: number): number | null {
  if (!Number.isFinite(rank) || rank <= 10) return null;
  const step = 10 ** (String(Math.floor(rank)).length - 1);
  const goal = Math.floor(rank / step) * step;
  if (goal < rank) return goal;
  // Ровно круглый ранг: 10 000 → 9 000, 4 000 → 3 000.
  return goal === step ? (step / 10) * 9 : goal - step;
}

/** Цель по числу: ближайшее круглое число хотя бы на 10% больше. */
export function countGoal(n: number): number | null {
  if (!Number.isFinite(n) || n < 10) return null;
  const step = 10 ** (String(Math.floor(n)).length - 1);
  let goal = (Math.floor(n / step) + 1) * step;
  while (goal < n * 1.1) goal += step;
  return goal;
}

/** Цель по pp: следующая «десятка», не меньше чем на 5pp выше. */
export function ppGoal(pp: number): number | null {
  if (!Number.isFinite(pp) || pp < 10) return null;
  return Math.ceil((pp + 5) / 10) * 10;
}

/** Цель по точности (0..1): следующие +0,5% в процентах. null у самого потолка. */
export function accuracyGoal(acc: number): number | null {
  const p = acc * 100;
  if (!Number.isFinite(p) || p <= 0 || p >= 99.5) return null;
  return Math.ceil((p + 0.1) * 2) / 2;
}

/**
 * Подсказки для капсулы времени из цифр игрока: сначала по его статистике, в конце общие.
 * Игрок может взять подсказку как есть, поправить её или написать своё.
 */
export function capsuleIdeas(data: WrappedData, locale: Locale, dict: Dictionary): string[] {
  const t = dict.slides.capsule.ideas;
  const out: string[] = [];
  const rank = data.rank?.current;
  const rg = rank ? rankGoal(rank) : null;
  if (rg) out.push(fill(t.rank, { rank: formatNumber(rg, locale) }, locale));
  const cg = data.plays ? countGoal(data.plays.total) : null;
  if (cg) out.push(fill(t.plays, { n: formatNumber(cg, locale) }, locale));
  const pg = data.topPlays ? ppGoal(data.topPlays.best.pp) : null;
  if (pg) out.push(fill(t.pp, { pp: formatNumber(pg, locale) }, locale));
  const ag = data.extras.accuracy > 0 ? accuracyGoal(data.extras.accuracy) : null;
  if (ag) out.push(fill(t.accuracy, { acc: formatNumber(ag, locale, 1) }, locale));
  out.push(t.stubbornMap, t.streak);
  return out;
}
