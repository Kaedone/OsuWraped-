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
