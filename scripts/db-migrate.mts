/**
 * Применяет миграции к базе из DATABASE_URL.
 * Локально: npm run db:migrate. На Vercel запускается в vercel-build перед сборкой.
 */
// Превью-деплои Vercel не трогают базу: боевой DATABASE_URL доступен только в Production
// (план ИБ), и миграции из ветки PR не должны применяться к боевой базе.
if (process.env.VERCEL_ENV && process.env.VERCEL_ENV !== "production") {
  console.log(`Миграции пропущены: VERCEL_ENV=${process.env.VERCEL_ENV}.`);
  process.exit(0);
}

const { getDb } = await import("../lib/db/client");
const { runMigrations } = await import("../lib/db/migrations");

const applied = await runMigrations(getDb());
console.log(applied.length ? `Применены миграции: ${applied.join(", ")}` : "База уже актуальна.");
