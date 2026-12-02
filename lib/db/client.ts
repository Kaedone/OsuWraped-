import { neon } from "@neondatabase/serverless";
import { requireEnv } from "@/lib/env";

/**
 * Минимальный интерфейс базы: один параметризованный запрос, ответ — строки.
 * В проде это Neon по HTTP, в тестах pg-mem (см. lib/db/test-db.ts).
 * Значения подставляются только через $1, $2…, никогда строкой в SQL.
 */
export interface Db {
  query<T = Record<string, unknown>>(text: string, params?: unknown[]): Promise<T[]>;
  /**
   * Несколько запросов одной транзакцией: либо выполнятся все, либо ни один.
   * Неинтерактивная (как sql.transaction в Neon по HTTP): результаты запросов внутри
   * друг другу не видны, поэтому все запросы и параметры известны заранее.
   */
  transaction(statements: Statement[]): Promise<void>;
}

export interface Statement {
  text: string;
  params?: unknown[];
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
    transaction: async (statements) => {
      if (statements.length === 0) return;
      await sql.transaction((txn) => statements.map((s) => txn.query(s.text, s.params ?? [])));
    },
  };
  return cached;
}
