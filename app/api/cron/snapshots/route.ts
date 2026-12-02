import { connection, type NextRequest } from "next/server";
import { requireEnv } from "@/lib/env";
import { getDb } from "@/lib/db/client";
import { purgeExpiredWrapped } from "@/lib/db/cache";
import { purgeExpiredSessions } from "@/lib/db/sessions";
import { purgeInactiveUsers } from "@/lib/db/erase";
import { purgeOldErrors, recordError, sendTelegram } from "@/lib/monitoring";
import { runSnapshotJob } from "@/lib/db/snapshot-job";
import { appClient, getUserStatistics } from "@/lib/osu";

/** Лимит функции на бесплатном Vercel. Работу заканчиваем с запасом. */
export const maxDuration = 60;
const BUDGET_MS = 50_000;

/**
 * Ежедневный cron (vercel.json): чистит протухший кэш, сессии и неактивных игроков, затем снимает
 * статистику посетителей. Vercel сам присылает заголовок Authorization: Bearer CRON_SECRET.
 */
export async function GET(request: NextRequest) {
  await connection();
  const startedAt = Date.now();
  const { cronSecret } = requireEnv(["cronSecret"]);
  if (request.headers.get("authorization") !== `Bearer ${cronSecret}`) {
    return Response.json({ error: "unauthorized" }, { status: 401 });
  }

  const db = getDb();
  const purged = {
    wrapped: await purgeExpiredWrapped(db),
    sessions: await purgeExpiredSessions(db),
    // Срок хранения из Политики конфиденциальности: 365 дней после последнего визита.
    inactiveUsers: await purgeInactiveUsers(db),
    errorLog: await purgeOldErrors(db),
  };
  // Токен приложения и общий ограничитель запросов из lib/osu; 404 (игрок удалён) → null.
  const client = appClient();
  const snapshots = await runSnapshotJob({
    db,
    fetchStats: (userId, ruleset) => getUserStatistics(client, userId, ruleset),
    deadline: startedAt + BUDGET_MS,
  });
  if (snapshots.stoppedBy === "errors") {
    // osu! API подряд отвечает ошибками: снимки встали. В журнал и в Telegram.
    await recordError(
      { db, notify: sendTelegram },
      {
        kind: "cron",
        path: "/api/cron/snapshots",
        error: new Error(`snapshots stopped: ${snapshots.failed} failed in a row`),
      },
    );
  }
  return Response.json({ purged, snapshots });
}
