/**
 * Интеграционные тесты маршрутов входа (TEST-GAP-001): настоящие обработчики, база pg-mem,
 * а osu! (обмен code, /me, отзыв токена) подменён. Проверяем то, что видит браузер:
 * куда ведёт редирект, какие cookie ставятся и стираются, что осталось в базе.
 */
import { NextRequest } from "next/server";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import type { Db } from "@/lib/db/client";
import { createTestDb } from "@/lib/db/test-db";
import { STATE_COOKIE } from "@/lib/auth/osu-oauth";
import { SESSION_COOKIE, loadSession, startSession } from "@/lib/auth/session";
import { authDeps } from "@/lib/auth/server";
import { OsuApiError } from "@/lib/osu/errors";
import { RETURN_LOCALE_COOKIE } from "@/i18n/locales";

const APP = "https://ra.test";

// База подменяется на каждый тест; authDeps() кэширует объект Db, поэтому отдаём прокси.
let db: Db;
const dbProxy: Db = {
  query: (text, params) => db.query(text, params),
  transaction: (statements) => db.transaction(statements),
};

vi.mock("next/server", async (orig) => ({
  ...(await orig<typeof import("next/server")>()),
  connection: async () => {},
}));
vi.mock("@/lib/db/client", () => ({ getDb: () => dbProxy }));

const exchangeCode = vi.fn();
vi.mock("@/lib/auth/osu-oauth", async (orig) => ({
  ...(await orig<typeof import("@/lib/auth/osu-oauth")>()),
  exchangeCode: (...args: unknown[]) => exchangeCode(...args),
}));

const osuGet = vi.fn();
vi.mock("@/lib/osu/client", async (orig) => ({
  ...(await orig<typeof import("@/lib/osu/client")>()),
  createOsuClient: () => ({ get: osuGet }),
}));

const ENV = {
  APP_URL: APP,
  OSU_CLIENT_ID: "1",
  OSU_CLIENT_SECRET: "s",
  SESSION_SECRET: "k".repeat(40),
  DATABASE_URL: "postgres://unused",
};
const savedEnv: Record<string, string | undefined> = {};

const tokens = {
  token_type: "Bearer" as const,
  expires_in: 86400,
  access_token: "a",
  refresh_token: "r",
};

beforeAll(() => {
  for (const [k, v] of Object.entries(ENV)) {
    savedEnv[k] = process.env[k];
    process.env[k] = v;
  }
});
afterAll(() => {
  for (const [k, v] of Object.entries(savedEnv)) {
    if (v === undefined) delete process.env[k];
    else process.env[k] = v;
  }
  vi.unstubAllGlobals();
});

beforeEach(async () => {
  db = await createTestDb();
  exchangeCode.mockReset().mockResolvedValue(tokens);
  osuGet.mockReset().mockResolvedValue({ id: 7, username: "tester" });
  // Отзыв токена на osu! (signOut): сеть не трогаем.
  vi.stubGlobal(
    "fetch",
    vi.fn(async () => new Response(null, { status: 204 })),
  );
  vi.spyOn(console, "error").mockImplementation(() => {});
});

function req(
  path: string,
  init: { method?: string; cookies?: Record<string, string>; origin?: string } = {},
) {
  const headers = new Headers();
  if (init.cookies) {
    headers.set(
      "cookie",
      Object.entries(init.cookies)
        .map(([k, v]) => `${k}=${v}`)
        .join("; "),
    );
  }
  if (init.origin) headers.set("origin", init.origin);
  return new NextRequest(new URL(path, APP), { method: init.method ?? "GET", headers });
}

const location = (res: Response) => {
  const url = new URL(res.headers.get("location")!);
  return url.pathname + url.search;
};
/** Cookie, которое ответ стирает (Max-Age=0 или дата в прошлом). */
const deletes = (res: Response, name: string) =>
  res.headers
    .getSetCookie()
    .some((c) => c.startsWith(`${name}=`) && /Max-Age=0|Expires=Thu, 01 Jan 1970/i.test(c));
const setCookie = (res: Response, name: string) =>
  res.headers.getSetCookie().find((c) => c.startsWith(`${name}=`) && !/Max-Age=0/i.test(c));

async function signedIn(userId = 7) {
  return startSession(authDeps(), userId, tokens);
}

async function addUserRows(userId: number) {
  await db.query(
    `INSERT INTO wrapped_cache (user_id, ruleset, year, data, calc_version) VALUES ($1, 'osu', 2026, '{}', 'v1')`,
    [userId],
  );
}
const cacheRows = async (userId: number) =>
  (await db.query(`SELECT 1 FROM wrapped_cache WHERE user_id = $1`, [userId])).length;

describe("GET /api/auth/callback", () => {
  const GET = async (r: NextRequest) => (await import("./callback/route")).GET(r);
  const withState = { [STATE_COOKIE]: "st" };

  it("отказ на osu! ведёт на /?auth=cancelled и стирает state", async () => {
    const res = await GET(req("/api/auth/callback?error=access_denied", { cookies: withState }));
    expect(location(res)).toBe("/?auth=cancelled");
    expect(deletes(res, STATE_COOKIE)).toBe(true);
    expect(exchangeCode).not.toHaveBeenCalled();
  });

  it("без code: /?auth=invalid", async () => {
    const res = await GET(req("/api/auth/callback?state=st", { cookies: withState }));
    expect(location(res)).toBe("/?auth=invalid");
  });

  it("state не совпадает с cookie: /?auth=invalid, code не обменивается", async () => {
    const res = await GET(req("/api/auth/callback?code=c&state=evil", { cookies: withState }));
    expect(location(res)).toBe("/?auth=invalid");
    expect(exchangeCode).not.toHaveBeenCalled();
  });

  it("нет cookie со state: /?auth=invalid", async () => {
    const res = await GET(req("/api/auth/callback?code=c&state=st"));
    expect(location(res)).toBe("/?auth=invalid");
    expect(exchangeCode).not.toHaveBeenCalled();
  });

  it("успешный вход: сессия в базе, cookie httpOnly/Secure/Lax, редирект на /year", async () => {
    const res = await GET(req("/api/auth/callback?code=c&state=st", { cookies: withState }));
    expect(location(res)).toBe("/year");
    const cookie = setCookie(res, SESSION_COOKIE)!;
    expect(cookie).toMatch(/HttpOnly/i);
    expect(cookie).toMatch(/Secure/i);
    expect(cookie).toMatch(/SameSite=lax/i);
    const value = decodeURIComponent(cookie.split(";")[0].split("=").slice(1).join("="));
    const session = await loadSession(authDeps(), value);
    expect(session?.userId).toBe(7);
    expect(deletes(res, STATE_COOKIE)).toBe(true);
  });

  it("язык возврата из cookie попадает в адрес итогов", async () => {
    const res = await GET(
      req("/api/auth/callback?code=c&state=st", {
        cookies: { ...withState, [RETURN_LOCALE_COOKIE]: "en" },
      }),
    );
    expect(location(res)).toBe("/year?lang=en");
  });

  it("osu! отверг code (4xx): /?auth=invalid, сессии нет", async () => {
    exchangeCode.mockRejectedValue(new OsuApiError(400, "/oauth/token"));
    const res = await GET(req("/api/auth/callback?code=c&state=st", { cookies: withState }));
    expect(location(res)).toBe("/?auth=invalid");
    expect(setCookie(res, SESSION_COOKIE)).toBeUndefined();
  });

  it("osu! недоступен (5xx, 429, сеть): /?auth=unavailable", async () => {
    for (const err of [
      new OsuApiError(503, "/oauth/token"),
      new OsuApiError(429, "/oauth/token"),
      new TypeError("fetch failed"),
    ]) {
      exchangeCode.mockRejectedValueOnce(err);
      const res = await GET(req("/api/auth/callback?code=c&state=st", { cookies: withState }));
      expect(location(res)).toBe("/?auth=unavailable");
    }
  });

  it("база не ответила при создании сессии: /?auth=unavailable", async () => {
    db.query = async () => {
      throw new Error("db down");
    };
    const res = await GET(req("/api/auth/callback?code=c&state=st", { cookies: withState }));
    expect(location(res)).toBe("/?auth=unavailable");
    expect(setCookie(res, SESSION_COOKIE)).toBeUndefined();
  });
});

describe("POST /api/auth/logout", () => {
  const POST = async (r: NextRequest) => (await import("./logout/route")).POST(r);

  it("без сессии: 303 на главную и чистит cookie", async () => {
    const res = await POST(req("/api/auth/logout", { method: "POST", origin: APP }));
    expect(res.status).toBe(303);
    expect(location(res)).toBe("/");
    expect(deletes(res, SESSION_COOKIE)).toBe(true);
  });

  it("с сессией: удаляет её из базы", async () => {
    const { cookieValue } = await signedIn();
    const res = await POST(
      req("/api/auth/logout?lang=en", {
        method: "POST",
        origin: APP,
        cookies: { [SESSION_COOKIE]: cookieValue },
      }),
    );
    expect(location(res)).toBe("/?lang=en");
    expect(await loadSession(authDeps(), cookieValue)).toBeNull();
  });

  it("чужой Origin: 403, сессия жива", async () => {
    const { cookieValue } = await signedIn();
    const res = await POST(
      req("/api/auth/logout", {
        method: "POST",
        origin: "https://evil.test",
        cookies: { [SESSION_COOKIE]: cookieValue },
      }),
    );
    expect(res.status).toBe(403);
    expect(await loadSession(authDeps(), cookieValue)).not.toBeNull();
  });

  it("поддельная cookie сессии: просто выходит, ничего не ломается", async () => {
    const res = await POST(
      req("/api/auth/logout", {
        method: "POST",
        origin: APP,
        cookies: { [SESSION_COOKIE]: "forged.sig" },
      }),
    );
    expect(res.status).toBe(303);
  });
});

describe("POST /api/auth/delete", () => {
  const POST = async (r: NextRequest) => (await import("./delete/route")).POST(r);

  it("без сессии: /?auth=expired, ничего не удаляет", async () => {
    await addUserRows(7);
    const res = await POST(req("/api/auth/delete", { method: "POST", origin: APP }));
    expect(location(res)).toBe("/?auth=expired");
    expect(await cacheRows(7)).toBe(1);
  });

  it("чужой Origin: 403, данные на месте", async () => {
    const { cookieValue } = await signedIn();
    await addUserRows(7);
    const res = await POST(
      req("/api/auth/delete", {
        method: "POST",
        origin: "https://evil.test",
        cookies: { [SESSION_COOKIE]: cookieValue },
      }),
    );
    expect(res.status).toBe(403);
    expect(await cacheRows(7)).toBe(1);
  });

  it("без Origin и Referer: 403, данные на месте", async () => {
    const { cookieValue } = await signedIn();
    await addUserRows(7);
    const res = await POST(
      req("/api/auth/delete", { method: "POST", cookies: { [SESSION_COOKIE]: cookieValue } }),
    );
    expect(res.status).toBe(403);
    expect(await cacheRows(7)).toBe(1);
  });

  it("стирает только данные вошедшего игрока, чистит cookie, ведёт на /?deleted=1", async () => {
    const { cookieValue } = await signedIn(7);
    const other = await signedIn(8);
    await addUserRows(7);
    await addUserRows(8);
    const res = await POST(
      req("/api/auth/delete", {
        method: "POST",
        origin: APP,
        cookies: { [SESSION_COOKIE]: cookieValue },
      }),
    );
    expect(location(res)).toBe("/?deleted=1");
    expect(deletes(res, SESSION_COOKIE)).toBe(true);
    expect(await cacheRows(7)).toBe(0);
    expect(await loadSession(authDeps(), cookieValue)).toBeNull();
    expect(await cacheRows(8)).toBe(1);
    expect(await loadSession(authDeps(), other.cookieValue)).not.toBeNull();
  });

  it("сбой базы посреди удаления: ничего не удалено, cookie не тронута, /?deleted=failed", async () => {
    const { cookieValue } = await signedIn();
    await addUserRows(7);
    const real = db.transaction.bind(db);
    db.transaction = (statements) =>
      // Последний DELETE падает: транзакция должна откатить предыдущие.
      real([...statements, { text: "DELETE FROM no_such_table WHERE user_id = $1", params: [7] }]);
    const res = await POST(
      req("/api/auth/delete", {
        method: "POST",
        origin: APP,
        cookies: { [SESSION_COOKIE]: cookieValue },
      }),
    );
    expect(location(res)).toBe("/?deleted=failed");
    expect(deletes(res, SESSION_COOKIE)).toBe(false);
    expect(await cacheRows(7)).toBe(1);
    expect(await loadSession(authDeps(), cookieValue)).not.toBeNull();
  });
});
