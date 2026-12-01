import { requireEnv } from "@/lib/env";
import { OSU_TOKEN_URL } from "@/lib/auth/osu-oauth";
import { OsuApiError } from "./errors";

/**
 * Токен приложения (client credentials, scope public): чтение публичных профилей и скоров.
 * Кэшируется в памяти процесса до истечения (минус минута), параллельные запросы ждут один.
 */
export interface AppTokenSource {
  get(): Promise<string>;
  /** Сбросить кэш (после 401) и получить новый. */
  refresh(): Promise<string>;
}

export function createAppTokenSource(opts: {
  clientId: string;
  clientSecret: string;
  fetchImpl?: typeof fetch;
  now?: () => number;
}): AppTokenSource {
  const fetchImpl = opts.fetchImpl ?? fetch;
  const now = opts.now ?? Date.now;
  let cached: { token: string; expiresAt: number } | null = null;
  let pending: Promise<string> | null = null;

  async function fetchToken(): Promise<string> {
    const res = await fetchImpl(OSU_TOKEN_URL, {
      method: "POST",
      headers: { Accept: "application/json", "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        client_id: opts.clientId,
        client_secret: opts.clientSecret,
        grant_type: "client_credentials",
        scope: "public",
      }),
      cache: "no-store",
    });
    if (!res.ok) throw new OsuApiError(res.status, "/oauth/token");
    const body = (await res.json()) as { access_token: string; expires_in: number };
    cached = { token: body.access_token, expiresAt: now() + (body.expires_in - 60) * 1000 };
    return body.access_token;
  }

  function load(): Promise<string> {
    pending ??= fetchToken().finally(() => {
      pending = null;
    });
    return pending;
  }

  return {
    get() {
      if (cached && cached.expiresAt > now()) return Promise.resolve(cached.token);
      return load();
    },
    refresh() {
      cached = null;
      return load();
    },
  };
}

let shared: AppTokenSource | null = null;

/** Общий источник токена приложения из OSU_CLIENT_ID / OSU_CLIENT_SECRET. */
export function appTokenSource(): AppTokenSource {
  if (!shared) {
    const { osuClientId, osuClientSecret } = requireEnv(["osuClientId", "osuClientSecret"]);
    shared = createAppTokenSource({ clientId: osuClientId, clientSecret: osuClientSecret });
  }
  return shared;
}
