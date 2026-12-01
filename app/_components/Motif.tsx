/**
 * Толстый слайдер с обратной стрелкой на конце: мотив «Пульс 2». Рисуется в системе координат
 * 0 0 100 177.8 (как слайд 9:16) и растягивается на родителя. Ставить в пустые зоны, не под текст.
 * Цвета: --ink (обводка), --acc (тело), --ar (стрелка); по умолчанию крем, роза, вино.
 */
export function SliderMotif({
  d,
  head,
  className = "",
}: {
  d: string;
  head: [number, number];
  className?: string;
}) {
  const [x, y] = head;
  return (
    <svg
      className={`ra-slider ${className}`}
      viewBox="0 0 100 177.8"
      preserveAspectRatio="none"
      aria-hidden="true"
    >
      <path className="ra-slider-edge" d={d} />
      <path className="ra-slider-body" d={d} />
      <g className="ra-slider-head">
        <circle cx={x} cy={y} r={7.4} />
        <path d={`M${x + 3.6} ${y}H${x - 3.4}M${x - 0.7} ${y - 3} ${x - 3.7} ${y}l3 3`} />
      </g>
    </svg>
  );
}

/** Знак Reverse Arrow: круг с обратной стрелкой. Нарисован с нуля, не ассет osu!. */
export function Mark({ className = "size-7" }: { className?: string }) {
  return (
    <svg className={`ra-mark ${className}`} viewBox="0 0 24 24" aria-hidden="true">
      <circle cx="12" cy="12" r="11" />
      <path d="M17.5 12H7.5M11.5 7.5 7 12l4.5 4.5" />
    </svg>
  );
}

/** Логотип: знак и название шрифтом Dela Gothic One. */
export function Logo({ name }: { name: string }) {
  return (
    <span className="font-display flex items-center gap-2 text-lg leading-none">
      <Mark />
      {name}
    </span>
  );
}

/** Знак с кругом подхода для экрана загрузки. */
export function ApproachMark() {
  return (
    <span className="relative inline-grid size-20 place-items-center" aria-hidden="true">
      <span className="ra-approach" />
      <Mark className="size-20" />
    </span>
  );
}
