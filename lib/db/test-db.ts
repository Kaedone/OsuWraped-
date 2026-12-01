import { newDb } from "pg-mem";
import type { Db } from "./client";
import { runMigrations } from "./migrations";

/** База в памяти со всеми миграциями. Только для тестов. */
export async function createTestDb(): Promise<Db> {
  const mem = newDb();
  const { Pool } = mem.adapters.createPg();
  const pool = new Pool();
  const db: Db = {
    query: async <T>(text: string, params: unknown[] = []) =>
      (await pool.query(text, params)).rows as T[],
  };
  await runMigrations(db);
  return db;
}
