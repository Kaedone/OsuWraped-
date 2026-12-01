import { beforeEach, describe, expect, it, vi } from "vitest";
import type { Db } from "@/lib/db/client";
import { upsertVisitorMetrics } from "@/lib/db/metrics";
import { createTestDb } from "@/lib/db/test-db";
import { SessionExpiredError } from "@/lib/auth/session";
import type { OsuClient, Query } from "@/lib/osu/client";
import { OsuApiError } from "@/lib/osu/errors";
import { loadFixture, type FixtureLabel } from "@/mocks/fixtures";
import { contractProblems } from "@/types/contract";
import { parseRuleset } from "./config";
import { getWrapped } from "./get-wrapped";
import { wrappedErrorKind } from "./server";

const NOW = new Date("2026-12-01T12:00:00Z");

/** Клиент osu!, который отвечает фикстурами вместо сети. */
function fixtureClient(label: FixtureLabel) {
  const f = loadFixture(label);
  const get = vi.fn(async (path: string, query: Query = {}) => {
    if (path === "/me/osu") return f.me;
    if (path.endsWith("/scores/best")) {
      const offset = Number(query.offset ?? 0);
      return f.best.slice(offset, offset + Number(query.limit ?? 100));
    }
    if (path.endsWith("/beatmapsets/most_played")) return f.mostPlayed;
    if (path.endsWith("/scores/firsts")) return f.firsts;
    if (path === "/users") {
      return { users: (query.ids as number[]).map((id) => ({ id, username: `mapper_${id}` })) };
    }
    throw new Error(`unexpected ${path}`);
  });
  return { client: { get } as unknown as OsuClient, get, me: f.me };
}

let db: Db;
beforeEach(async () => {
  db = await createTestDb();
});

const count = async (table: string) =>
  Number((await db.query<{ n: string }>(`SELECT count(*) AS n FROM ${table}`))[0].n);

describe("getWrapped", () => {
  it("собирает итог по фикстурам, кладёт в кэш, метрики, отслеживание и снимок", async () => {
    const { client, get, me } = fixtureClient("rank10k");
    const log = vi.fn();
    const data = await getWrapped(
      { db, client, now: () => NOW, log },
      { userId: me.id, ruleset: "osu" },
    );
    expect(contractProblems(data)).toEqual([]);
    expect(log).not.toHaveBeenCalled();
    expect(data.year).toBe(2026);
    expect(data.ruleset).toBe("osu");
    expect(get.mock.calls.length).toBeLessThanOrEqual(7);
    expect(await count("wrapped_cache")).toBe(1);
    expect(await count("visitor_metrics")).toBe(1);
    expect(await count("tracked_users")).toBe(1);
    expect(await count("stat_snapshots")).toBe(1);
    // Выборка из одного игрока: сравнений нет.
    expect(data.plays?.comparison ?? null).toBeNull();
  });

  it("второй раз отдаёт кэш без запросов к osu!", async () => {
    const { client, get, me } = fixtureClient("top100");
    const deps = { db, client, now: () => NOW };
    const first = await getWrapped(deps, { userId: me.id, ruleset: "osu" });
    get.mockClear();
    const second = await getWrapped(deps, { userId: me.id, ruleset: "osu" });
    expect(get).not.toHaveBeenCalled();
    expect(second).toEqual(first);
  });

  it("новичок: короткая версия тоже проходит контракт", async () => {
    const { client, me } = fixtureClient("newbie");
    const data = await getWrapped(
      { db, client, now: () => NOW },
      { userId: me.id, ruleset: "osu" },
    );
    expect(contractProblems(data)).toEqual([]);
  });

  it("при выборке ≥ 200 проставляет сравнение, если игрок выше половины", async () => {
    for (let i = 0; i < 250; i++) {
      await upsertVisitorMetrics(
        db,
        { userId: 1_000_000 + i, ruleset: "osu", year: 2026 },
        { plays: 1, hours: 0, newTop200: 0, medals: 0 },
      );
    }
    const { client, me } = fixtureClient("rank10k");
    const data = await getWrapped(
      { db, client, now: () => NOW },
      { userId: me.id, ruleset: "osu" },
    );
    expect(data.plays?.comparison?.percentile).toBeGreaterThanOrEqual(90);
    expect(data.plays?.comparison?.sampleSize).toBeGreaterThanOrEqual(200);
  });

  it("ниже половины сравнение не показываем", async () => {
    for (let i = 0; i < 250; i++) {
      await upsertVisitorMetrics(
        db,
        { userId: 1_000_000 + i, ruleset: "osu", year: 2026 },
        { plays: 1e9, hours: 1e9, newTop200: 1e9, medals: 1e9 },
      );
    }
    const { client, me } = fixtureClient("rank10k");
    const data = await getWrapped(
      { db, client, now: () => NOW },
      { userId: me.id, ruleset: "osu" },
    );
    expect(data.plays?.comparison ?? null).toBeNull();
    expect(data.hours?.comparison ?? null).toBeNull();
  });

  it("не смешивает игроков, если токен чужой", async () => {
    const { client } = fixtureClient("rank10k");
    await expect(
      getWrapped({ db, client, now: () => NOW }, { userId: 42, ruleset: "osu" }),
    ).rejects.toThrow(/session user/);
    expect(await count("wrapped_cache")).toBe(0);
  });
});

describe("ошибки и параметры", () => {
  it("wrappedErrorKind", () => {
    expect(wrappedErrorKind(new SessionExpiredError())).toBe("expired");
    expect(wrappedErrorKind(new OsuApiError(401, "/me"))).toBe("expired");
    expect(wrappedErrorKind(new OsuApiError(503, "/me"))).toBe("unavailable");
    expect(wrappedErrorKind(new Error("db down"))).toBe("unavailable");
  });

  it("parseRuleset", () => {
    expect(parseRuleset(null)).toBe("osu");
    expect(parseRuleset("mania")).toBe("mania");
    expect(parseRuleset("hack")).toBe("osu");
    expect(parseRuleset(["taiko", "osu"])).toBe("taiko");
  });
});
