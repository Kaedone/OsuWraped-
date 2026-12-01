import type { ApiMonthCount } from "@/types/osu-api";

/** Год по UTC из ISO-строки. */
export function utcYear(iso: string): number {
  return new Date(iso).getUTCFullYear();
}

/** 12 значений январь..декабрь за `year`; месяцы без игр (их нет в ответе) = 0. */
export function monthsOfYear(counts: ApiMonthCount[], year: number): number[] {
  const out = new Array<number>(12).fill(0);
  for (const c of counts) {
    const [y, m] = c.start_date.split("-").map(Number);
    if (y === year && m >= 1 && m <= 12) out[m - 1] += c.count;
  }
  return out;
}

export function sum(xs: number[]): number {
  return xs.reduce((a, b) => a + b, 0);
}

export function round(x: number, digits = 0): number {
  const f = 10 ** digits;
  return Math.round(x * f) / f;
}

/** Индекс первого максимума. */
export function argMax(xs: number[]): number {
  let best = 0;
  for (let i = 1; i < xs.length; i++) if (xs[i] > xs[best]) best = i;
  return best;
}

/** Самый частый ключ; при равенстве побеждает тот, что встретился раньше. */
export function mostCommon<T>(
  items: T[],
  key: (t: T) => string | number,
): {
  item: T;
  count: number;
} | null {
  const counts = new Map<string | number, { item: T; count: number }>();
  for (const it of items) {
    const k = key(it);
    const e = counts.get(k);
    if (e) e.count++;
    else counts.set(k, { item: it, count: 1 });
  }
  let best: { item: T; count: number } | null = null;
  for (const e of counts.values()) if (!best || e.count > best.count) best = e;
  return best;
}

/** "//b.ppy.sh/..." → "https://b.ppy.sh/...". */
export function absoluteUrl(url: string): string {
  return url.startsWith("//") ? `https:${url}` : url;
}
