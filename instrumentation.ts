import type { Instrumentation } from "next";

/**
 * Необработанные ошибки сервера (страницы, роуты, действия): в журнал Neon и алерт в Telegram.
 * Только Node-окружение; ошибки мониторинга сюда не возвращаются (recordError не бросает).
 */
export const onRequestError: Instrumentation.onRequestError = async (err, request, context) => {
  if (process.env.NEXT_RUNTIME !== "nodejs") return;
  const { getDb } = await import("@/lib/db/client");
  const { recordError, sendTelegram } = await import("@/lib/monitoring");
  let db;
  try {
    db = getDb();
  } catch {
    return; // нет DATABASE_URL (локально или сборка): писать некуда
  }
  await recordError(
    { db, notify: sendTelegram },
    { kind: context.routeType, path: request.path, error: err },
  );
};
