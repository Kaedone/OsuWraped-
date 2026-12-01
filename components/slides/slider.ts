/**
 * Мотив «слайдер с обратной стрелкой»: толстая кривая в координатах слайда 0 0 100 177.8.
 * Пути для каждого слайда стоят в пустых зонах раскладки (см. slides/*.tsx).
 */

export const SLIDE_VIEWBOX = { w: 100, h: 177.8 } as const;

export interface SliderShape {
  d: string; // путь кривой
  head: [number, number]; // где головка со стрелкой
}

/** Путь стрелки внутри головки (стрелка влево, «обратная»). */
export function arrowPath([x, y]: [number, number], r = 7.4): string {
  const k = r / 7.4;
  return `M${x + 3.6 * k} ${y}H${x - 3.4 * k}M${x - 0.7 * k} ${y - 3 * k} ${x - 3.7 * k} ${y}l${3 * k} ${3 * k}`;
}

type Pt = [number, number];

/** Сглаженный путь через точки (Catmull-Rom → кубические Безье). */
export function smoothPath(pts: Pt[]): string {
  if (pts.length === 0) return "";
  const f = (n: number) => +n.toFixed(2);
  let d = `M${f(pts[0][0])} ${f(pts[0][1])}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[Math.max(i - 1, 0)];
    const p1 = pts[i];
    const p2 = pts[i + 1];
    const p3 = pts[Math.min(i + 2, pts.length - 1)];
    const c1: Pt = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6];
    const c2: Pt = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
    d += ` C${f(c1[0])} ${f(c1[1])} ${f(c2[0])} ${f(c2[1])} ${f(p2[0])} ${f(p2[1])}`;
  }
  return d;
}

/**
 * Слайдер-график ранга за 90 дней: меньше ранг = выше. Дни без ранга (0) пропускаем,
 * точек берём немного, чтобы кривая была плавной. null, если точек меньше двух.
 */
export function rankSlider(
  history: number[],
  box = { x0: -4, x1: 84, yTop: 112, yBottom: 160 },
  samples = 7,
): SliderShape | null {
  const pts = history.map((r, i) => [i, r] as const).filter(([, r]) => r > 0);
  if (pts.length < 2) return null;
  const picked: (readonly [number, number])[] = [];
  for (let k = 0; k < samples; k++) {
    picked.push(pts[Math.round((k * (pts.length - 1)) / (samples - 1))]);
  }
  const ranks = picked.map(([, r]) => r);
  const lo = Math.min(...ranks);
  const span = Math.max(...ranks) - lo;
  const last = history.length - 1 || 1;
  const xy: Pt[] = picked.map(([i, r]) => [
    box.x0 + ((box.x1 - box.x0) * i) / last,
    span === 0
      ? (box.yTop + box.yBottom) / 2
      : box.yTop + ((r - lo) / span) * (box.yBottom - box.yTop),
  ]);
  return { d: smoothPath(xy), head: xy[xy.length - 1] };
}
