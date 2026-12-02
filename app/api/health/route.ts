import { connection } from "next/server";
import { getDb } from "@/lib/db/client";
import { missingEnv, missingLegalEnv } from "@/lib/env";
import { sendTelegram } from "@/lib/monitoring";

/**
 * Проверка для внешнего пинга (UptimeRobot): настройка окружения и живая база.
 * Если Neon не отвечает, отдаёт 503, и пинг сообщает о сбое. Значения переменных не показываем.
 */
export async function GET() {
  await connection(); // только во время запроса, не при сборке
  const missing = missingEnv();
  let dbOk = false;
  try {
    await getDb().query("SELECT 1");
    dbOk = true;
  } catch (error) {
    // Базы нет, так что в журнал не пишем, но алерт отправляем (не чаще раза в 15 минут на экземпляр).
    await alertDbDown(error);
  }
  const ok = missing.length === 0 && dbOk;
  return Response.json(
    // Юридические переменные не ломают сайт, поэтому отдельно и не влияют на ok.
    { ok, db: dbOk, missing, missingLegal: missingLegalEnv() },
    { status: ok ? 200 : 503, headers: { "Cache-Control": "no-store" } },
  );
}

let lastDbAlert = 0;

async function alertDbDown(error: unknown) {
  const now = Date.now();
  if (now - lastDbAlert < 15 * 60 * 1000) return;
  lastDbAlert = now;
  console.error("[health] database check failed", error);
  await sendTelegram("Reverse Arrow: база данных не отвечает (/api/health вернул 503).");
}
