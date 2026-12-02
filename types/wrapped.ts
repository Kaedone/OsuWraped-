/**
 * Контракт WrappedData: всё, что нужно слайдам, плееру и картинкам для шеринга.
 *
 * Кто пишет: расчёты (lib/stats, T4). Кто читает: слайды (T6), картинки (T7),
 * кэш (T5 хранит как JSON). Тексты слайдов здесь не лежат: они в словаре i18n
 * и подставляют числа отсюда.
 *
 * Правила:
 * - Слайд, данных для которого нет, не попадает в `slides` (и его блок равен null).
 *   Нули на экране не рисуем.
 * - Режим (`ruleset`) всегда параметр. Ничего не завязано на osu!standard.
 * - Меняется только через тимлида; при несовместимом изменении растёт `schemaVersion`.
 */

import type { Ruleset } from "./osu-api";

export const WRAPPED_SCHEMA_VERSION = 1 as const;

/** Сколько превью максимум в `WrappedData.playlist`. */
export const PLAYLIST_MAX = 12;

/**
 * Насколько данным можно верить. UI показывает подпись по этому полю:
 * exact: без подписи; estimate: «примерно»; all_time: «за всё время»;
 * last_90_days: «за последние 90 дней».
 */
export type Reliability = "exact" | "estimate" | "all_time" | "last_90_days";

/** Слайды в порядке показа. Номера совпадают с таблицей «Слайды» в плане. */
export const SLIDE_IDS = [
  "intro", // 1
  "plays", // 2
  "peakMonth", // 3
  "hours", // 4
  "topPlay", // 5
  "newTopPlays", // 6
  "mods", // 7
  "mostPlayed", // 8
  "favourites", // 9
  "rank", // 10
  "medals", // 11
  "archetype", // 12
  "capsule", // 13: капсула времени (цели на 2027), только в плеере со входом
  "summary", // 14
] as const;
export type SlideId = (typeof SLIDE_IDS)[number];

/** Карта для слайдов, обложек и музыки. */
export interface MapRef {
  beatmapId: number;
  beatmapsetId: number;
  artist: string;
  title: string;
  version: string; // название сложности
  mapperName: string; // маппер именно этой сложности (может быть гость)
  mapperId: number;
  starRating: number; // без учёта модов
  coverUrl: string; // beatmapset.covers["cover@2x"]
  previewUrl: string; // https://b.ppy.sh/preview/{id}.mp3, ~10 с
}

/**
 * «Больше, чем у X% игроков, открывших свой итог». Только среди посетителей сайта:
 * массовую выборку через API делать нельзя (правила API). null, пока выборка < 200.
 */
export interface Comparison {
  /** 0..100: доля посетителей с меньшим значением. Если < 50, UI строку не показывает. */
  percentile: number;
  /** Размер выборки, по которой посчитано. */
  sampleSize: number;
}

/** Музыка слайда: превью карты. Звук начинается с первого тапа, цикл по ~10 с. */
export interface Soundtrack {
  beatmapsetId: number;
  artist: string;
  title: string;
  previewUrl: string;
}

export interface WrappedData {
  schemaVersion: typeof WRAPPED_SCHEMA_VERSION;
  /** Версия расчётов (T4). При смене кэш пересчитывается. */
  calcVersion: string;
  generatedAt: string; // ISO
  year: number;
  ruleset: Ruleset;

  /** Слайды, которые надо показать, в порядке показа. intro и summary есть всегда. */
  slides: SlideId[];
  /** Игр за год < 50: короткая версия с предложением вернуться. */
  isShortVersion: boolean;

  /** Фоновая музыка по умолчанию: превью топ-плея года, иначе самой играемой карты. */
  soundtrack: Soundtrack | null;
  /**
   * Плейлист сторис: превью мапсетов из скоров года по убыванию pp, до PLAYLIST_MAX (12),
   * без повторов beatmapsetId. Каждый слайд играет своё превью. Нет в кэше до stats-2:
   * тогда (и при пустом плейлисте) плеер играет `soundtrack`.
   */
  playlist?: Soundtrack[];

  /** Слайд 1 и карточка. */
  user: {
    id: number;
    username: string;
    avatarUrl: string;
    coverUrl: string;
    countryCode: string; // ISO-2, "RU"
    teamName: string | null;
    joinYear: number;
    yearsInGame: number;
  };

  /**
   * Слайды 2–3. ВНИМАНИЕ: osu! считает плейкаунт по месяцам по ВСЕМ режимам вместе.
   * Если rulesetShare < 0.9, UI подписывает «во всех режимах osu!».
   */
  plays: {
    total: number; // сумма за year
    previousYearTotal: number | null; // null, если игрок пришёл в этом году
    changePercent: number | null; // (total / previous - 1) * 100, округлено
    byMonth: number[]; // ровно 12 значений, январь..декабрь, месяцы без игр = 0
    peakMonth: number; // 0..11, месяц с максимумом
    currentMonthPartial: boolean; // год ещё не кончился
    rulesetShare: number; // доля выбранного режима в общем плейкаунте за всё время, 0..1
    comparison: Comparison | null;
    reliability: "exact";
  } | null;

  /** Слайд 4. Оценка: игры режима за год × личные секунды на игру. */
  hours: {
    value: number; // часы, округлено до целого
    comparison: Comparison | null;
    reliability: "estimate";
  } | null;

  /** Слайды 5–7. По топ-200 скорам игрока (больше API не отдаёт). */
  topPlays: {
    best: {
      map: MapRef;
      pp: number;
      accuracy: number; // 0..1
      mods: string[]; // ["HD", "DT"], без CL
      rank: string; // буква оценки: "SS", "S", "A"...
      maxCombo: number;
      isPerfectCombo: boolean;
      date: string; // ISO
    };
    newInTop100: number;
    newInTop200: number;
    topCount: number; // сколько всего топов есть (до 200)
    /** Комбинации модов, по убыванию доли. Без CL, NC→DT, PF→SD; "" = без модов (NM). */
    favouriteMods: { combo: string; share: number }[];
    comparison: Comparison | null; // по newInTop200
    reliability: "exact";
  } | null;

  /** Слайд 8. Самая играемая карта режима за всё время. */
  mostPlayed: {
    map: MapRef;
    count: number;
    reliability: "all_time";
  } | null;

  /** Слайд 9. По скорам года из топ-200. */
  favourites: {
    mapper: { userId: number; name: string; count: number } | null;
    artist: { name: string; count: number } | null;
    reliability: "estimate";
  } | null;

  /** Слайд 10. */
  rank: {
    current: number | null;
    countryRank: number | null;
    /** «Топ N% игроков мира»: global_rank_percent × 100. Точно, из API. */
    topPercent: number | null;
    history90: number[]; // 90 значений, последнее = сегодня, 0 = без ранга
    change90: number | null; // ранг сейчас минус ранг 90 дней назад; отрицательное = рост
    peak: { rank: number; date: string; inYear: boolean } | null;
    reliability: "last_90_days";
  } | null;

  /** Слайд 11. */
  medals: {
    countInYear: number;
    /** До 3 самых редких медалей года, редкие первыми. */
    rarest: {
      id: number;
      name: string;
      iconUrl: string;
      achievedPercent: number; // 0..100, уже в процентах
      date: string;
    }[];
    comparison: Comparison | null;
    reliability: "exact";
  } | null;

  /** Слайд 12. id из конфига архетипов режима; название и описание в словаре. */
  archetype: {
    id: string;
    /** Факты, на которых основан выбор, для подписи на слайде. */
    traits: { key: string; value: number }[];
    reliability: "estimate";
  } | null;

  /** Запасные факты: подставляются, если основного слайда нет. */
  extras: {
    replaysWatchedInYear: number;
    firstPlaces: number;
    dailyStreakBest: number;
    pp: number;
    accuracy: number; // 0..1
    maximumCombo: number;
  };
}
