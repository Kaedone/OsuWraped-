import { neon } from "@neondatabase/serverless";
import { requireEnv } from "@/lib/env";

/**
 * Минимальный интерфейс базы: один параметризованный запрос, ответ — строки.
 * В проде это Neon по HTTP, в тестах pg-mem (см. lib/db/test-db.ts).
 * Значения подставляются только через $1, $2…, никогда строкой в SQL.
 */
export interface Db {
  query<T = Record<string, unknown>>(text: string, params?: unknown[]): Promise<T[]>;
}

let cached: Db | null = null;

/** База из DATABASE_URL. Создаётся один раз на процесс. */
export function getDb(): Db {
  if (cached) return cached;
  const { databaseUrl } = requireEnv(["databaseUrl"]);
  const sql = neon(databaseUrl);
  cached = {
    query: async <T>(text: string, params: unknown[] = []) =>
      (await sql.query(text, params)) as T[],
  };
  return cached;
}
