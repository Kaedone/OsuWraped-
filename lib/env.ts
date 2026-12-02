/**
 * Серверные переменные окружения. Только для серверного кода:
 * никогда не импортируй этот модуль из клиентских компонентов.
 * Список переменных и пояснения лежат в .env.example.
 */

export type ServerEnv = {
  appUrl: string;
  osuClientId: string;
  osuClientSecret: string;
  databaseUrl: string;
  sessionSecret: string;
  cronSecret: string;
};

const KEYS = {
  appUrl: "APP_URL",
  osuClientId: "OSU_CLIENT_ID",
  osuClientSecret: "OSU_CLIENT_SECRET",
  databaseUrl: "DATABASE_URL",
  sessionSecret: "SESSION_SECRET",
  cronSecret: "CRON_SECRET",
} as const satisfies Record<keyof ServerEnv, string>;

type Source = Record<string, string | undefined>;

/** Имена переменных, которые не заданы (пустая строка считается незаданной). */
export function missingEnv(
  keys: (keyof ServerEnv)[] = Object.keys(KEYS) as (keyof ServerEnv)[],
  source: Source = process.env,
): string[] {
  return keys.map((k) => KEYS[k]).filter((name) => !source[name]?.trim());
}

/** Читает нужные переменные и падает с понятной ошибкой, если чего-то нет. */
export function requireEnv<K extends keyof ServerEnv>(
  keys: K[],
  source: Source = process.env,
): Pick<ServerEnv, K> {
  const missing = missingEnv(keys, source);
  if (missing.length > 0) {
    throw new Error(`Не заданы переменные окружения: ${missing.join(", ")}. См. .env.example.`);
  }
  const out = {} as Pick<ServerEnv, K>;
  for (const k of keys) {
    const value = source[KEYS[k]]!.trim();
    out[k] = (k === "appUrl" ? value.replace(/\/+$/, "") : value) as ServerEnv[K];
  }
  return out;
}

/**
 * Данные оператора для Политики и Условий (/privacy, /terms). Не обязательны для работы сайта,
 * поэтому не в ServerEnv: пустое значение показывается на странице как «[не указано]».
 * ФИО и почту держим в окружении, а не в коде: репозиторий публичный.
 */
export const LEGAL_KEYS = {
  operatorName: "LEGAL_OPERATOR_NAME",
  contactEmail: "LEGAL_CONTACT_EMAIL",
  dbLocation: "LEGAL_DB_LOCATION",
} as const;

export type LegalEnv = Record<keyof typeof LEGAL_KEYS, string | null>;

export function legalEnv(source: Source = process.env): LegalEnv {
  const read = (name: string) => source[name]?.trim() || null;
  return {
    operatorName: read(LEGAL_KEYS.operatorName),
    contactEmail: read(LEGAL_KEYS.contactEmail),
    dbLocation: read(LEGAL_KEYS.dbLocation),
  };
}

/** Какие переменные для юридических страниц не заданы (для /api/health). */
export function missingLegalEnv(source: Source = process.env): string[] {
  return Object.values(LEGAL_KEYS).filter((name) => !source[name]?.trim());
}

/**
 * Коды подтверждения прав на сайт для Google Search Console и Яндекс.Вебмастера (мета-теги
 * на главной). Не секрет, но зависят от аккаунта владельца, поэтому в окружении.
 */
export const SEO_KEYS = {
  google: "GOOGLE_SITE_VERIFICATION",
  yandex: "YANDEX_VERIFICATION",
} as const;

export function seoEnv(source: Source = process.env): Record<keyof typeof SEO_KEYS, string | null> {
  const read = (name: string) => source[name]?.trim() || null;
  return { google: read(SEO_KEYS.google), yandex: read(SEO_KEYS.yandex) };
}

/**
 * Telegram-бот для алертов об ошибках (lib/monitoring). Не обязательны: без них ошибки
 * всё равно пишутся в журнал, просто алерт не уходит. Токен бота секретный, только в Vercel.
 */
export const TELEGRAM_KEYS = {
  botToken: "TELEGRAM_BOT_TOKEN",
  chatId: "TELEGRAM_CHAT_ID",
} as const;

export function telegramEnv(
  source: Source = process.env,
): Record<keyof typeof TELEGRAM_KEYS, string | null> {
  const read = (name: string) => source[name]?.trim() || null;
  return { botToken: read(TELEGRAM_KEYS.botToken), chatId: read(TELEGRAM_KEYS.chatId) };
}
