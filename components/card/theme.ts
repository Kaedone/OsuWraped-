/**
 * Цвета и шрифт карточек. Временные, нейтральные, как в плеере: после выбора дизайна
 * меняются здесь (и шрифты в fonts/).
 */
export const CARD_THEME = {
  background: "#09090b", // zinc-950
  panel: "rgba(255,255,255,0.06)",
  text: "#fafafa",
  muted: "#a1a1aa", // zinc-400
  accent: "#f472b6", // pink-400
  font: "Inter",
} as const;

export const CARD_SIZES = {
  /** Сторис: Instagram, VK, Telegram. */
  story: { width: 1080, height: 1920 },
  /** Превью ссылки (Open Graph). */
  og: { width: 1200, height: 630 },
} as const;

export type CardFormat = keyof typeof CARD_SIZES;

export function isCardFormat(v: unknown): v is CardFormat {
  return v === "story" || v === "og";
}
