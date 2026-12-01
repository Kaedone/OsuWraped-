import { describe, expect, it, vi } from "vitest";
import {
  buildAuthorizeUrl,
  createState,
  exchangeCode,
  refreshTokens,
  revokeToken,
} from "./osu-oauth";

describe("osu! OAuth", () => {
  it("строит ссылку авторизации с нужными параметрами", () => {
    const url = new URL(
      buildAuthorizeUrl({ clientId: "123", appUrl: "https://wrapped.dev", state: "abc" }),
    );
    expect(url.origin + url.pathname).toBe("https://osu.ppy.sh/oauth/authorize");
    expect(Object.fromEntries(url.searchParams)).toEqual({
      client_id: "123",
      redirect_uri: "https://wrapped.dev/api/auth/callback",
      response_type: "code",
      scope: "identify public",
      state: "abc",
    });
  });

  it("генерирует разные state достаточной длины", () => {
    const a = createState();
    expect(a).toMatch(/^[A-Za-z0-9_-]{43}$/);
    expect(createState()).not.toBe(a);
  });

  it("меняет code на токен POST-запросом", async () => {
    const fetchImpl = vi.fn(async () =>
      Response.json({
        token_type: "Bearer",
        expires_in: 86400,
        access_token: "t",
        refresh_token: "r",
      }),
    );
    const token = await exchangeCode({
      clientId: "1",
      clientSecret: "s",
      appUrl: "http://localhost:3000",
      code: "c",
      fetchImpl,
    });
    expect(token.access_token).toBe("t");
    const [url, init] = fetchImpl.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe("https://osu.ppy.sh/oauth/token");
    const body = new URLSearchParams(init.body as URLSearchParams);
    expect(body.get("grant_type")).toBe("authorization_code");
    expect(body.get("redirect_uri")).toBe("http://localhost:3000/api/auth/callback");
  });

  it("бросает OsuApiError при неуспешном ответе", async () => {
    const fetchImpl = vi.fn(async () => new Response("no", { status: 401 }));
    await expect(
      refreshTokens({ clientId: "1", clientSecret: "s", refreshToken: "r", fetchImpl }),
    ).rejects.toMatchObject({ status: 401 });
  });

  it("refresh шлёт grant_type=refresh_token", async () => {
    const fetchImpl = vi.fn(async () =>
      Response.json({ token_type: "Bearer", expires_in: 1, access_token: "a", refresh_token: "b" }),
    );
    await refreshTokens({ clientId: "1", clientSecret: "s", refreshToken: "r", fetchImpl });
    const body = new URLSearchParams(
      (fetchImpl.mock.calls[0] as unknown as [string, RequestInit])[1].body as URLSearchParams,
    );
    expect(body.get("grant_type")).toBe("refresh_token");
    expect(body.get("refresh_token")).toBe("r");
  });

  it("revokeToken не бросает при сетевой ошибке", async () => {
    const fetchImpl = vi.fn(async () => {
      throw new TypeError("offline");
    });
    await expect(revokeToken("t", fetchImpl)).resolves.toBe(false);
  });
});
