import { OSU_API_VERSION_HEADER, type ApiUserStatistics, type Ruleset } from "@/types/osu-api";
import { requireEnv } from "@/lib/env";
import type { FetchStats } from "@/lib/db/snapshot-job";

/**
 * Временный источник статистики для cron: токен приложения (client credentials)
 * и GET /users/{id}/{ruleset}. TODO: заменить на клиент из lib/osu (T3),
 * когда он будет смержен, чтобы cron шёл через общий ограничитель запросов.
 */
export function createFetchStats(fetchImpl: typeof fetch = fetch): FetchStats {
  let token: string | null = null;

  async function getToken(): Promise<string> {
    if (token) return token;
    const { osuClientId, osuClientSecret } = requireEnv(["osuClientId", "osuClientSecret"]);
    const res = await fetchImpl("https://osu.ppy.sh/oauth/token", {
      method: "POST",
      headers: { Accept: "application/json", "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        client_id: osuClientId,
        client_secret: osuClientSecret,
        grant_type: "client_credentials",
        scope: "public",
      }),
    });
    if (!res.ok) throw new Error(`osu! client credentials failed: HTTP ${res.status}`);
    token = ((await res.json()) as { access_token: string }).access_token;
    return token;
  }

  return async (userId: number, ruleset: Ruleset) => {
    const res = await fetchImpl(`https://osu.ppy.sh/api/v2/users/${userId}/${ruleset}?key=id`, {
      headers: {
        Accept: "application/json",
        Authorization: `Bearer ${await getToken()}`,
        ...OSU_API_VERSION_HEADER,
      },
    });
    if (res.status === 404) return null;
    if (!res.ok) throw new Error(`osu! GET /users/${userId}/${ruleset}: HTTP ${res.status}`);
    const user = (await res.json()) as { statistics?: ApiUserStatistics };
    return user.statistics ?? null;
  };
}
