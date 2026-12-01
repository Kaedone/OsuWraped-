import { Dela_Gothic_One, Onest } from "next/font/google";

/**
 * Шрифты стиля «Пульс 2» (design/STYLE.md): Dela Gothic One для цифр и заголовков,
 * Onest для текста. Оба с кириллицей. Подключаются в app/layout.tsx как CSS-переменные
 * --font-dela и --font-onest; в Tailwind это font-display и font-sans.
 */
export const dela = Dela_Gothic_One({
  weight: "400",
  subsets: ["latin", "cyrillic"],
  variable: "--font-dela",
  display: "swap",
});

export const onest = Onest({
  weight: ["400", "600", "800"],
  subsets: ["latin", "cyrillic"],
  variable: "--font-onest",
  display: "swap",
});
