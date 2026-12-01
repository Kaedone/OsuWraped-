import { beforeEach, describe, expect, it, vi } from "vitest";
import type { Db } from "@/lib/db/client";
import { createTestDb } from "@/lib/db/test-db";
import { createLimiter } from "@/lib/osu/limiter";
import { deriveKeys } from "./crypto";
import {
  SessionExpiredError,
  accessToken,
  endSession,
  loadSession,
  startSession,
  userClient,
  type AuthDeps,
} from "./session";

const tokens = (n: number) => ({
  token_type: "Bearer" as const,
  expires_in: 86400,
  access_token: `access-${n}`,
  refresh_token: `refresh-${n}`,
});

let db: Db;
let t: number;
let deps: AuthDeps;

beforeEach(async () => {
  db = await createTestDb();
  t = Date.parse("2026-12-01T00:00:00Z");
  deps = {
    db,
    keys: deriveKeys("s".repeat(40)),
    clientId: "1",
    clientSecret: "secret",
    now: () => new Date(t),
    limiter: createLimiter({ intervalMs: 0 }),
    fetchImpl: vi.fn(async () => Response.json(tokens(2))),
  };
});

describe("сессии", () => {
  it("в БД только шифротекст, сессия читается по cookie", async () => {
    const { cookieValue } = await startSession(deps, 42, tokens(1));
    const rows = await db.query<{ access_token_enc: string; refresh_token_enc: string }>(
      "SELECT access_token_enc, refresh_token_enc FROM sessions",
    );
    expect(JSON.stringify(rows)).not.toContain("access-1");
    expect(JSON.stringify(rows)).not.toContain("refresh-1");

    const session = await loadSession(deps, cookieValue);
    expect(session?.userId).toBe(42);
    expect(await accessToken(deps, session!)).toBe("access-1");
    expect(deps.fetchImpl).not.toHaveBeenCalled();
  });

  it("подделанный или чужой cookie не проходит", async () => {
    const { cookieValue } = await startSession(deps, 42, tokens(1));
    expect(await loadSession(deps, cookieValue + "x")).toBeNull();
    expect(
      await loadSession({ ...deps, keys: deriveKeys("z".repeat(40)) }, cookieValue),
    ).toBeNull();
    expect(await loadSession(deps, undefined)).toBeNull();
  });

  it("сессия живёт 30 дней", async () => {
    const { cookieValue } = await startSession(deps, 42, tokens(1));
    t += 31 * 24 * 3600 * 1000;
    expect(await loadSession(deps, cookieValue)).toBeNull();
  });

  it("истёкший access token обновляется через refresh и сохраняется", async () => {
    const { cookieValue } = await startSession(deps, 42, tokens(1));
    t += 86400 * 1000;
    const session = (await loadSession(deps, cookieValue))!;
    expect(await accessToken(deps, session)).toBe("access-2");
    const body = new URLSearchParams(
      (vi.mocked(deps.fetchImpl!).mock.calls[0] as unknown as [string, RequestInit])[1]
        .body as URLSearchParams,
    );
    expect(body.get("refresh_token")).toBe("refresh-1");

    const again = (await loadSession(deps, cookieValue))!;
    expect(await accessToken(deps, again)).toBe("access-2");
    expect(deps.fetchImpl).toHaveBeenCalledTimes(1);
  });

  it("отозванный refresh token удаляет сессию и даёт SessionExpiredError", async () => {
    deps.fetchImpl = vi.fn(async () => new Response("{}", { status: 401 }));
    const { cookieValue } = await startSession(deps, 42, tokens(1));
    t += 86400 * 1000;
    const session = (await loadSession(deps, cookieValue))!;
    await expect(accessToken(deps, session)).rejects.toBeInstanceOf(SessionExpiredError);
    expect(await loadSession(deps, cookieValue)).toBeNull();
  });

  it("если osu! лежит, сессия остаётся", async () => {
    deps.fetchImpl = vi.fn(async () => new Response("{}", { status: 503 }));
    const { cookieValue } = await startSession(deps, 42, tokens(1));
    t += 86400 * 1000;
    const session = (await loadSession(deps, cookieValue))!;
    await expect(accessToken(deps, session)).rejects.toMatchObject({ status: 503 });
    expect(await loadSession(deps, cookieValue)).not.toBeNull();
  });

  it("userClient на 401 делает refresh и повторяет запрос", async () => {
    const fetchImpl = vi
      .fn()
      .mockResolvedValueOnce(new Response("{}", { status: 401 }))
      .mockResolvedValueOnce(Response.json(tokens(2)))
      .mockResolvedValueOnce(Response.json({ id: 42 }));
    deps.fetchImpl = fetchImpl;
    const { session } = await startSession(deps, 42, tokens(1));
    await expect(userClient(deps, session).get("/me")).resolves.toEqual({ id: 42 });
    const last = fetchImpl.mock.calls[2] as unknown as [string, RequestInit];
    expect(last[1].headers).toMatchObject({ Authorization: "Bearer access-2" });
  });

  it("выход удаляет сессию", async () => {
    const { cookieValue, session } = await startSession(deps, 42, tokens(1));
    await endSession(deps, session);
    expect(await loadSession(deps, cookieValue)).toBeNull();
  });
});
