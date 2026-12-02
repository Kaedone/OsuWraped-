import { OSU_API_BASE } from "@/lib/osu/client";
import { OsuApiError } from "@/lib/osu/errors";

/**
 * Минимальный клиент OAuth 2.0 (authorization code) для osu! API v2.
 * Документация: https://osu.ppy.sh/docs/index.html#authorization-code-grant
 *
 * Обмен code на токены, refresh и отзыв токена. Сессии и шифрование лежат в lib/auth/session.ts.
 */

export const OSU_AUTHORIZE_URL = "https://osu.ppy.sh/oauth/authorize";
export const OSU_TOKEN_URL = "https://osu.ppy.sh/oauth/token";

/** identify: кто вошёл (GET /me); public: чтение профилей и скоров. */
export const OSU_SCOPES = ["identify", "public"] as const;

export const STATE_COOKIE = "osu_oauth_state";
export const CALLBACK_PATH = "/api/auth/callback";

export function redirectUri(appUrl: string): string {
  return `${appUrl}${CALLBACK_PATH}`;
}

export function buildAuthorizeUrl(params: {
  clientId: string;
  appUrl: string;
  state: string;
}): string {
  const url = new URL(OSU_AUTHORIZE_URL);
  url.searchParams.set("client_id", params.clientId);
  url.searchParams.set("redirect_uri", redirectUri(params.appUrl));
  url.searchParams.set("response_type", "code");
  url.searchParams.set("scope", OSU_SCOPES.join(" "));
  url.searchParams.set("state", params.state);
  return url.toString();
}

/** Случайный state для защиты от CSRF, 32 байта в base64url. */
export function createState(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(32));
  return Buffer.from(bytes).toString("base64url");
}

export type OsuTokenResponse = {
  token_type: "Bearer";
  expires_in: number;
  access_token: string;
  refresh_token: string;
};

async function postToken(
  body: Record<string, string>,
  fetchImpl: typeof fetch,
): Promise<OsuTokenResponse> {
  const res = await fetchImpl(OSU_TOKEN_URL, {
    method: "POST",
    headers: { Accept: "application/json", "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams(body),
    cache: "no-store",
  });
  if (!res.ok) {
    throw new OsuApiError(
      res.status,
      "/oauth/token",
      `osu! token request failed: HTTP ${res.status}`,
    );
  }
  return (await res.json()) as OsuTokenResponse;
}

/** Меняет code из callback на токены игрока. */
export function exchangeCode(params: {
  clientId: string;
  clientSecret: string;
  appUrl: string;
  code: string;
  fetchImpl?: typeof fetch;
}): Promise<OsuTokenResponse> {
  return postToken(
    {
      client_id: params.clientId,
      client_secret: params.clientSecret,
      code: params.code,
      grant_type: "authorization_code",
      redirect_uri: redirectUri(params.appUrl),
    },
    params.fetchImpl ?? fetch,
  );
}

/** Новый access token по refresh token. osu! выдаёт и новый refresh token, старый сгорает. */
export function refreshTokens(params: {
  clientId: string;
  clientSecret: string;
  refreshToken: string;
  fetchImpl?: typeof fetch;
}): Promise<OsuTokenResponse> {
  return postToken(
    {
      client_id: params.clientId,
      client_secret: params.clientSecret,
      refresh_token: params.refreshToken,
      grant_type: "refresh_token",
      scope: OSU_SCOPES.join(" "),
    },
    params.fetchImpl ?? fetch,
  );
}

const REVOKE_TIMEOUT_MS = 3000;

/** Отзывает токен на стороне osu! (выход, удаление данных). Ошибки не бросает, ждёт до 3 с. */
export async function revokeToken(
  accessToken: string,
  fetchImpl: typeof fetch = fetch,
): Promise<boolean> {
  try {
    const res = await fetchImpl(`${OSU_API_BASE}/oauth/tokens/current`, {
      method: "DELETE",
      headers: { Accept: "application/json", Authorization: `Bearer ${accessToken}` },
      cache: "no-store",
      // Отзыв только по возможности: долго ждать osu! при выходе не будем.
      signal: AbortSignal.timeout(REVOKE_TIMEOUT_MS),
    });
    return res.ok;
  } catch {
    return false;
  }
}
