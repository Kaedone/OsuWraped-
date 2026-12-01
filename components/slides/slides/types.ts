import type { Dictionary, Locale } from "@/i18n";
import type { WrappedData } from "@/types";
import type { PlayerStrings } from "../strings";

export interface SlideProps {
  data: WrappedData;
  locale: Locale;
  dict: Dictionary;
  ui: PlayerStrings;
  /** Начать историю сначала (кнопка на последнем слайде). */
  onRestart?: () => void;
}
