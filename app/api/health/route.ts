import { connection } from "next/server";
import { missingEnv } from "@/lib/env";

/** Проверка настройки окружения: какие переменные не заданы (без значений). */
export async function GET() {
  await connection(); // только во время запроса, не при сборке
  const missing = missingEnv();
  return Response.json({ ok: missing.length === 0, missing });
}
