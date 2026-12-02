import { describe, expect, it, vi } from "vitest";
import { createTestDb } from "@/lib/db/test-db";
import { deriveKeys } from "./crypto";
import { loadSession, startSession, type AuthDeps } from "./session";
import { signOut } from "./sign-out";

const tokens = {
  token_type: "Bearer" as const,
  expires_in: 86400,
  access_token: "a",
  refresh_token: "r",
};

async function setup() {
  const db = await createTestDb();
  const fetchImpl = vi.fn(async () => new Response(null, { status: 204 }));
  const deps: AuthDeps = {
    db,
    keys: deriveKeys("k".repeat(40)),
    clientId: "1",
    clientSecret: "s",
    fetchImpl,
  };
  return { db, deps, fetchImpl };
}

describe("signOut", () => {
  it("отзывает токен и удаляет только эту сессию", async () => {
    const { deps, fetchImpl } = await setup();
    const a = await startSession(deps, 7, tokens);
    const b = await startSession(deps, 7, tokens);
    await signOut(deps, a.session);
    expect(fetchImpl).toHaveBeenCalledWith(
      "https://osu.ppy.sh/api/v2/oauth/tokens/current",
      expect.objectContaining({ method: "DELETE" }),
    );
    expect(await loadSession(deps, a.cookieValue)).toBeNull();
    expect(await loadSession(deps, b.cookieValue)).not.toBeNull();
  });

  it("удаление данных стирает все сессии игрока, чужие не трогает", async () => {
    const { deps } = await setup();
    const a = await startSession(deps, 7, tokens);
    const b = await startSession(deps, 7, tokens);
    const other = await startSession(deps, 8, tokens);
    await signOut(deps, a.session, { eraseData: true });
    expect(await loadSession(deps, b.cookieValue)).toBeNull();
    expect(await loadSession(deps, other.cookieValue)).not.toBeNull();
  });

  it("выходит, даже если osu! не ответил", async () => {
    const { deps } = await setup();
    deps.fetchImpl = vi.fn(async () => {
      throw new TypeError("offline");
    });
    const a = await startSession(deps, 7, tokens);
    await signOut(deps, a.session);
    expect(await loadSession(deps, a.cookieValue)).toBeNull();
  });

  it("сбой базы при удалении: ошибка наружу, ничего не стёрто, токен не отозван", async () => {
    const { db, deps, fetchImpl } = await setup();
    const a = await startSession(deps, 7, tokens);
    const broken = { ...db, transaction: async () => Promise.reject(new Error("db down")) };
    await expect(signOut({ ...deps, db: broken }, a.session, { eraseData: true })).rejects.toThrow(
      "db down",
    );
    expect(fetchImpl).not.toHaveBeenCalled();
    expect(await loadSession(deps, a.cookieValue)).not.toBeNull();
  });

  it("сначала стирает, потом отзывает токен", async () => {
    const { db, deps } = await setup();
    const order: string[] = [];
    const tracked = {
      ...db,
      transaction: async (st: Parameters<typeof db.transaction>[0]) => {
        order.push("erase");
        return db.transaction(st);
      },
    };
    deps.fetchImpl = vi.fn(async () => {
      order.push("revoke");
      return new Response(null, { status: 204 });
    });
    const a = await startSession(deps, 7, tokens);
    await signOut({ ...deps, db: tracked }, a.session, { eraseData: true });
    expect(order).toEqual(["erase", "revoke"]);
  });
});
