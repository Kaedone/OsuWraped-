import type { ApiMe, ApiMostPlayed, ApiScore, MedalCatalog, Ruleset } from "@/types/osu-api";
import type { WrappedData } from "@/types/wrapped";

/** Версия расчётов. Поднимать при любом изменении результата: кэш (T5) пересчитается. */
export const CALC_VERSION = "stats-1";

/**
 * Всё, что нужно расчётам. Собирает сборка (/api/wrapped) из ответов клиента T3.
 * Функции lib/stats ничего не запрашивают сами и не читают часы: `now` передаётся явно.
 */
export interface WrappedInput {
  year: number;
  ruleset: Ruleset;
  /** Момент расчёта. Нужен для «текущий месяц неполный» и generatedAt. */
  now: Date;
  /** GET /me/{ruleset} */
  me: ApiMe;
  /** GET /users/{id}/scores/best?mode={ruleset}, обе страницы (до 200 скоров). */
  best: ApiScore[];
  /** GET /users/{id}/beatmapsets/most_played (первая страница достаточна). */
  mostPlayed: ApiMostPlayed[];
  /** Сколько первых мест (scores/firsts). Необязательно: нет данных = 0. */
  firstsCount?: number;
  /**
   * Ники мапперов гостевых сложностей: user_id → username (GET /users?ids[]=…).
   * Какие id запросить, подскажет `neededUserIds(input)` (не больше 3).
   */
  userNames?: Record<number, string>;
  /** Каталог медалей (data/medals.json). */
  medalCatalog: MedalCatalog;
}

export type { WrappedData };
