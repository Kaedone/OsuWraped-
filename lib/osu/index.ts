/** Клиент osu! API v2 (T3). Только для сервера: токены и запросы в браузер не попадают. */
import { appTokenSource } from "./app-token";
import { createOsuClient, type OsuClient } from "./client";

export * from "./client";
export * from "./endpoints";
export * from "./errors";
export { createLimiter, osuLimiter, type Limiter } from "./limiter";
export { appTokenSource, createAppTokenSource, type AppTokenSource } from "./app-token";

/** Клиент с токеном приложения: публичные профили и скоры (cron, снимки). */
export function appClient(): OsuClient {
  const source = appTokenSource();
  return createOsuClient({ getToken: () => source.get(), onUnauthorized: () => source.refresh() });
}
