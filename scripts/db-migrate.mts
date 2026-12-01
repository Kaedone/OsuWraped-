/**
 * Применяет миграции к базе из DATABASE_URL.
 * Локально: npm run db:migrate. На Vercel запускается в vercel-build перед сборкой.
 */
import { getDb } from "../lib/db/client";
import { runMigrations } from "../lib/db/migrations";

const applied = await runMigrations(getDb());
console.log(applied.length ? `Применены миграции: ${applied.join(", ")}` : "База уже актуальна.");
