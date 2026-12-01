import { connection } from "next/server";
import { missingEnv, missingLegalEnv } from "@/lib/env";

/** Проверка настройки окружения: какие переменные не заданы (без значений). */
export async function GET() {
  await connection(); // только во время запроса, не при сборке
  const missing = missingEnv();
  // Юридические переменные не ломают сайт, поэтому отдельно и не влияют на ok.
  return Response.json({ ok: missing.length === 0, missing, missingLegal: missingLegalEnv() });
}
