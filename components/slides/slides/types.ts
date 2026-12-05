import type { Dictionary, Locale } from "@/i18n";
import type { WrappedData } from "@/types";
import type { PlayerStrings } from "../strings";

export interface SlideProps {
  data: WrappedData;
  locale: Locale;
  dict: Dictionary;
  ui: PlayerStrings;
  /** Адрес картинки для шеринга (/api/card…). Без него кнопки «Поделиться» нет. */
  cardUrl?: string;
  /** Адрес API капсулы времени (/api/capsule?ruleset=…). Без него слайд только картинка. */
  capsuleUrl?: string;
  /** Начать историю сначала (кнопка на последнем слайде). */
  onRestart?: () => void;
  /** Поставить историю на паузу (игрок открыл пояснение и читает). */
  onPause?: () => void;
}
