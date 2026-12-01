/**
 * Минимальный клиент OAuth 2.0 (authorization code) для osu! API v2.
 * Документация: https://osu.ppy.sh/docs/index.html#authorization-code-grant
 *
 * Это заглушка из каркаса (T1): вход проверяется до конца (обмен кода на токен и GET /me),
 * но сессии и хранение токенов делает задача T8.
 */

export const OSU_AUTHORIZE_URL = "https://osu.ppy.sh/oauth/authorize";
export const OSU_TOKEN_URL = "https://osu.ppy.sh/oauth/token";
export const OSU_API_BASE = "https://osu.ppy.sh/api/v2";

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

export async function exchangeCode(params: {
  clientId: string;
  clientSecret: string;
  appUrl: string;
  code: string;
  fetchImpl?: typeof fetch;
}): Promise<OsuTokenResponse> {
  const fetchImpl = params.fetchImpl ?? fetch;
  const res = await fetchImpl(OSU_TOKEN_URL, {
    method: "POST",
    headers: { Accept: "application/json", "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      client_id: params.clientId,
      client_secret: params.clientSecret,
      code: params.code,
      grant_type: "authorization_code",
      redirect_uri: redirectUri(params.appUrl),
    }),
  });
  if (!res.ok) {
    throw new Error(`osu! token exchange failed: HTTP ${res.status}`);
  }
  return (await res.json()) as OsuTokenResponse;
}

/** Минимум полей из GET /me, который нужен заглушке. Полный тип делает T2. */
export type OsuMe = { id: number; username: string };

export async function fetchMe(
  accessToken: string,
  fetchImpl: typeof fetch = fetch,
): Promise<OsuMe> {
  const res = await fetchImpl(`${OSU_API_BASE}/me/osu`, {
    headers: { Accept: "application/json", Authorization: `Bearer ${accessToken}` },
  });
  if (!res.ok) {
    throw new Error(`osu! GET /me failed: HTTP ${res.status}`);
  }
  const me = (await res.json()) as OsuMe;
  return { id: me.id, username: me.username };
}
