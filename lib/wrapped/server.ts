import { getDb } from "@/lib/db/client";
import { getCurrentUserClient } from "@/lib/auth/server";
import { SessionExpiredError } from "@/lib/auth/session";
import { OsuApiError } from "@/lib/osu/errors";
import type { Ruleset } from "@/types/osu-api";
import type { WrappedData } from "@/types/wrapped";
import { getWrapped } from "./get-wrapped";

/**
 * Итог вошедшего игрока для роута и страницы. null: входа нет.
 * Бросает SessionExpiredError (войти заново) и OsuApiError (osu! недоступен).
 */
export async function getCurrentWrapped(ruleset: Ruleset): Promise<WrappedData | null> {
  const current = await getCurrentUserClient();
  if (!current) return null;
  return getWrapped(
    { db: getDb(), client: current.client },
    { userId: current.session.userId, ruleset },
  );
}

/**
 * Во что превратить ошибку сборки для игрока: expired (войти заново) или unavailable
 * (osu! или база не ответили, попробовать позже).
 */
export function wrappedErrorKind(err: unknown): "expired" | "unavailable" {
  if (err instanceof SessionExpiredError) return "expired";
  if (err instanceof OsuApiError && err.isUnauthorized) return "expired";
  return "unavailable";
}
