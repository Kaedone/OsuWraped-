import type { ReactNode } from "react";
import { Logo } from "./Motif";

/**
 * Каркас страниц 404 и сбоя: гигантский код или счётчик, слово в рамке, заголовок, текст и кнопки.
 * Мотив: слайдер «промахивается», кривая обрывается, а круг лежит в стороне с крестиком.
 * Только разметка, без состояния: звук и повтор приходят слотами.
 */
export function ErrorScreen({
  brand,
  big,
  frame,
  title,
  body,
  note,
  footer,
  children,
}: {
  brand: string;
  /** Гигантский элемент: «404» или кнопка со счётчиком комбо. */
  big: ReactNode;
  frame: string;
  title: string;
  body: string;
  note?: string;
  /** Подвал внутри того же фона, чтобы между экраном и подвалом не было шва. */
  footer?: ReactNode;
  /** Кнопки. */
  children: ReactNode;
}) {
  return (
    <div className="ra-grain relative flex flex-1 flex-col overflow-hidden">
      <MissedSlider />
      <header className="relative z-10 px-4 pt-5 sm:px-8">
        <Logo name={brand} />
      </header>
      <main className="relative z-10 mx-auto flex w-full max-w-2xl flex-1 flex-col items-start justify-center gap-5 px-4 py-12 sm:px-8">
        <div className="font-display text-[clamp(5rem,28vw,12rem)] leading-none">{big}</div>
        <span className="font-display border-rose text-rose inline-block -rotate-3 rounded-xl border-4 px-4 py-1 text-2xl uppercase sm:text-3xl">
          {frame}
        </span>
        <h1 className="font-display text-3xl leading-tight break-words sm:text-5xl">{title}</h1>
        <p className="text-cream/85 max-w-md text-lg leading-relaxed">{body}</p>
        {note && <p className="text-cream/50 text-sm">{note}</p>}
        <div className="mt-2 flex flex-wrap gap-3">{children}</div>
      </main>
      {footer}
    </div>
  );
}

/** Слайдер, который ушёл мимо круга: кривая обрывается, круг с крестиком в стороне. Два кадра: телефон и ПК. */
function MissedSlider() {
  return (
    <>
      <svg
        className="ra-slider opacity-25 md:hidden"
        viewBox="0 0 100 177.8"
        preserveAspectRatio="xMidYMid slice"
        aria-hidden="true"
      >
        <path className="ra-slider-edge" d="M-5 150C20 170 40 120 62 132S84 118 82 104" />
        <path className="ra-slider-body" d="M-5 150C20 170 40 120 62 132S84 118 82 104" />
        <MissMark x={90} y={70} />
      </svg>
      <svg
        className="ra-slider hidden opacity-25 md:block"
        viewBox="0 0 160 90"
        preserveAspectRatio="xMidYMid slice"
        aria-hidden="true"
      >
        <path className="ra-slider-edge" d="M-5 72C25 92 45 45 80 58S118 50 112 34" />
        <path className="ra-slider-body" d="M-5 72C25 92 45 45 80 58S118 50 112 34" />
        <MissMark x={138} y={24} />
      </svg>
    </>
  );
}

function MissMark({ x, y }: { x: number; y: number }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <circle r="7.4" fill="none" stroke="var(--ra-cream)" strokeWidth="1.4" opacity=".7" />
      <path
        d="M-3 -3 3 3M3 -3-3 3"
        stroke="var(--ra-raspberry)"
        strokeWidth="2"
        strokeLinecap="round"
      />
    </g>
  );
}

/** Общий стиль кнопок на страницах ошибок. */
export const ERROR_BUTTON_PRIMARY =
  "bg-rose text-wine font-semibold rounded-full px-6 py-3 transition-[opacity,scale] duration-150 ease-out hover:opacity-90 active:not-disabled:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cream";
export const ERROR_BUTTON_SECONDARY =
  "border-cream/40 text-cream font-semibold rounded-full border px-6 py-3 transition-[border-color,scale] duration-150 ease-out hover:border-cream active:not-disabled:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cream";
