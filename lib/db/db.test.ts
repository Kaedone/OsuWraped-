import { beforeEach, describe, expect, it, vi } from "vitest";
import type { ApiUserStatistics } from "@/types/osu-api";
import type { WrappedData } from "@/types/wrapped";
import type { Db } from "./client";
import { createTestDb } from "./test-db";
import { MIGRATIONS, runMigrations } from "./migrations";
import { getCachedWrapped, purgeExpiredWrapped, putCachedWrapped } from "./cache";
import {
  createSession,
  deleteSession,
  touchSession,
  getSession,
  purgeExpiredSessions,
  updateSessionTokens,
} from "./sessions";
import { touchTrackedUser } from "./tracking";
import { getSnapshots, insertSnapshot, listUsersDueForSnapshot } from "./snapshots";
import { MIN_PERCENTILE_SAMPLE, getPercentile, upsertVisitorMetrics } from "./metrics";
import { isPublished, listPublished, setPublished } from "./published";
import { sealCapsule } from "./capsules";
import { USER_TABLES, deleteAllUserData, purgeInactiveUsers } from "./erase";
import { runSnapshotJob } from "./snapshot-job";

const NOW = new Date("2026-12-10T12:00:00Z");
const HOUR = 60 * 60 * 1000;
const wrapped = (calcVersion = "calc-1") => ({ calcVersion, schemaVersion: 1 }) as WrappedData;
const stats = (pp: number): ApiUserStatistics =>
  ({
    pp,
    global_rank: 1000,
    country_rank: 50,
    play_count: 5000,
    accuracy: 0.98,
    play_time: 360000,
  }) as ApiUserStatistics;

let db: Db;
beforeEach(async () => {
  db = await createTestDb();
});

describe("migrations", () => {
  it("повторный запуск ничего не применяет", async () => {
    expect(await runMigrations(db)).toEqual([]);
    const rows = await db.query<{ id: string }>(`SELECT id FROM schema_migrations`);
    expect(rows.map((r) => r.id)).toEqual(MIGRATIONS.map((m) => m.id));
  });

  it("не пускает неизвестный режим", async () => {
    await expect(touchTrackedUser(db, 1, "catch" as never)).rejects.toThrow();
  });
});

describe("wrapped_cache", () => {
  const key = { userId: 7, ruleset: "osu" as const, year: 2026 };

  it("отдаёт свежий итог той же версии расчётов", async () => {
    await putCachedWrapped(db, { ...key, data: wrapped(), now: NOW });
    const got = await getCachedWrapped(db, {
      ...key,
      calcVersion: "calc-1",
      now: new Date(NOW.getTime() + 23 * HOUR),
    });
    expect(got).toEqual(wrapped());
  });

  it("не отдаёт итог старше 24 часов, другой версии или другого режима", async () => {
    await putCachedWrapped(db, { ...key, data: wrapped(), now: NOW });
    const later = new Date(NOW.getTime() + 25 * HOUR);
    expect(await getCachedWrapped(db, { ...key, calcVersion: "calc-1", now: later })).toBeNull();
    expect(await getCachedWrapped(db, { ...key, calcVersion: "calc-2", now: NOW })).toBeNull();
    expect(
      await getCachedWrapped(db, { ...key, ruleset: "taiko", calcVersion: "calc-1", now: NOW }),
    ).toBeNull();
  });

  it("перезаписывает итог и чистит протухшие", async () => {
    await putCachedWrapped(db, { ...key, data: wrapped("calc-1"), now: NOW });
    await putCachedWrapped(db, { ...key, data: wrapped("calc-2"), now: NOW });
    expect(await getCachedWrapped(db, { ...key, calcVersion: "calc-2", now: NOW })).not.toBeNull();
    await putCachedWrapped(db, { ...key, userId: 8, data: wrapped(), now: NOW });
    expect(await purgeExpiredWrapped(db, new Date(NOW.getTime() + 25 * HOUR))).toBe(2);
  });
});

describe("sessions", () => {
  const session = {
    id: "s1",
    userId: 7,
    accessTokenEnc: "enc-a",
    refreshTokenEnc: "enc-r",
    accessExpiresAt: new Date(NOW.getTime() + 24 * HOUR),
    expiresAt: new Date(NOW.getTime() + 30 * 24 * HOUR),
  };

  it("создаёт, читает, обновляет токены и удаляет", async () => {
    await createSession(db, session);
    expect(await getSession(db, "s1", NOW)).toEqual(session);
    const accessExpiresAt = new Date(NOW.getTime() + 48 * HOUR);
    await updateSessionTokens(db, "s1", {
      accessTokenEnc: "a2",
      refreshTokenEnc: "r2",
      accessExpiresAt,
    });
    expect(await getSession(db, "s1", NOW)).toMatchObject({
      accessTokenEnc: "a2",
      accessExpiresAt,
    });
    await touchSession(db, "s1", NOW);
    await deleteSession(db, "s1");
    expect(await getSession(db, "s1", NOW)).toBeNull();
  });

  it("просроченная сессия не читается и чистится", async () => {
    await createSession(db, session);
    const after = new Date(session.expiresAt.getTime() + 1);
    expect(await getSession(db, "s1", after)).toBeNull();
    expect(await purgeExpiredSessions(db, after)).toBe(1);
  });
});

describe("stat_snapshots", () => {
  it("один снимок в день и выборка игроков без снимка", async () => {
    await touchTrackedUser(db, 1, "osu", new Date(NOW.getTime() - 2 * HOUR));
    await touchTrackedUser(db, 2, "osu", NOW);
    await touchTrackedUser(db, 1, "mania", NOW);
    const snap = {
      userId: 1,
      ruleset: "osu" as const,
      date: "2026-12-10",
      pp: 5000.5,
      globalRank: 1000,
      countryRank: null,
      playCount: 5000,
      accuracy: 0.98,
      playTime: 360000,
    };
    expect(await insertSnapshot(db, snap)).toBe(true);
    expect(await insertSnapshot(db, { ...snap, pp: 1 })).toBe(false);

    const due = await listUsersDueForSnapshot(db, "2026-12-10", 10);
    expect(due).toHaveLength(2);
    expect(due).toContainEqual({ userId: 2, ruleset: "osu" });
    expect(due).toContainEqual({ userId: 1, ruleset: "mania" });
    expect(await listUsersDueForSnapshot(db, "2026-12-11", 10)).toHaveLength(3);

    expect(
      await getSnapshots(db, { userId: 1, ruleset: "osu", from: "2026-01-01", to: "2026-12-31" }),
    ).toEqual([snap]);
  });
});

describe("порядок обхода снимков", () => {
  it("сначала без снимков, потом по давности последнего снимка", async () => {
    const snap = (userId: number, date: string) =>
      insertSnapshot(db, {
        userId,
        ruleset: "osu",
        date,
        pp: 1,
        globalRank: null,
        countryRank: null,
        playCount: 1,
        accuracy: 1,
        playTime: 1,
      });
    await touchTrackedUser(db, 1, "osu", NOW); // снимок 9-го
    await touchTrackedUser(db, 2, "osu", new Date(NOW.getTime() - HOUR)); // снимок 1-го
    await touchTrackedUser(db, 3, "osu", new Date(NOW.getTime() - 2 * HOUR)); // без снимков
    await touchTrackedUser(db, 4, "osu", NOW); // без снимков, заходил позже 3
    await touchTrackedUser(db, 5, "osu", NOW); // уже снят сегодня
    await snap(1, "2026-12-09");
    await snap(2, "2026-12-01");
    await snap(5, "2026-12-10");
    const due = await listUsersDueForSnapshot(db, "2026-12-10", 10);
    expect(due.map((d) => d.userId)).toEqual([4, 3, 2, 1]);
    expect((await listUsersDueForSnapshot(db, "2026-12-10", 2)).map((d) => d.userId)).toEqual([
      4, 3,
    ]);
  });
});

describe("runSnapshotJob", () => {
  const fakeClock = () => {
    let t = 0;
    return {
      clock: () => t,
      sleep: async (ms: number) => {
        t += ms;
      },
    };
  };

  it("пишет снимки с паузой между запросами и пропускает пропавших игроков", async () => {
    for (const id of [1, 2, 3]) await touchTrackedUser(db, id, "osu", NOW);
    const fetchStats = vi.fn(async (id: number) => (id === 2 ? null : stats(id * 100)));
    const c = fakeClock();
    const res = await runSnapshotJob({ db, fetchStats, now: NOW, deadline: 60_000, ...c });
    expect(res).toEqual({
      date: "2026-12-10",
      written: 2,
      skipped: 1,
      failed: 0,
      stoppedBy: "done",
    });
    expect(c.clock()).toBe(4000); // 3 запроса, 2 паузы по 2 с
    // Повторный запуск в тот же день никого не трогает.
    fetchStats.mockClear();
    await runSnapshotJob({ db, fetchStats, now: NOW, deadline: 60_000, ...fakeClock() });
    expect(fetchStats).toHaveBeenCalledTimes(1); // игрок 2 без снимка, его пробуем снова
  });

  it("останавливается по времени и после серии ошибок", async () => {
    for (const id of [1, 2, 3, 4, 5]) await touchTrackedUser(db, id, "osu", NOW);
    const byTime = await runSnapshotJob({
      db,
      fetchStats: async () => stats(1),
      now: NOW,
      deadline: 3000,
      ...fakeClock(),
    });
    expect(byTime).toMatchObject({ written: 2, stoppedBy: "deadline" });

    const byErrors = await runSnapshotJob({
      db,
      fetchStats: async () => {
        throw new Error("429");
      },
      now: NOW,
      deadline: 60_000,
      ...fakeClock(),
    });
    expect(byErrors).toMatchObject({ failed: 3, stoppedBy: "errors" });
  });
});

describe("visitor_metrics", () => {
  const key = { ruleset: "osu" as const, year: 2026 };

  it("процентиль появляется только с выборки 200", async () => {
    for (let i = 0; i < MIN_PERCENTILE_SAMPLE - 1; i++) {
      await upsertVisitorMetrics(
        db,
        { ...key, userId: i },
        { plays: i, hours: 1, newTop200: 0, medals: 0 },
      );
    }
    expect(await getPercentile(db, { ...key, metric: "plays", value: 100 })).toBeNull();
    await upsertVisitorMetrics(
      db,
      { ...key, userId: 999 },
      { plays: 199, hours: 1, newTop200: 0, medals: 0 },
    );
    expect(await getPercentile(db, { ...key, metric: "plays", value: 150 })).toEqual({
      percentile: 75,
      sampleSize: 200,
    });
    expect(
      await getPercentile(db, { ...key, ruleset: "taiko", metric: "plays", value: 150 }),
    ).toBeNull();
  });

  it("отказывает в неизвестной метрике", async () => {
    await expect(
      getPercentile(db, { ...key, metric: "plays; DROP TABLE x" as never, value: 1 }),
    ).rejects.toThrow(/Unknown metric/);
  });
});

describe("published", () => {
  it("публикует, снимает и отдаёт ленту новыми первыми", async () => {
    const k = (userId: number) => ({ userId, ruleset: "osu" as const, year: 2026 });
    await setPublished(db, k(1), true, NOW);
    await setPublished(db, k(2), true, new Date(NOW.getTime() + HOUR));
    expect(await isPublished(db, k(1))).toBe(true);
    expect((await listPublished(db, { year: 2026, limit: 10 })).map((r) => r.userId)).toEqual([
      2, 1,
    ]);
    await setPublished(db, k(1), false);
    expect(await isPublished(db, k(1))).toBe(false);
    expect(await listPublished(db, { year: 2026, ruleset: "mania", limit: 10 })).toEqual([]);
  });
});

describe("deleteAllUserData", () => {
  async function seedUser(userId: number) {
    await putCachedWrapped(db, { userId, ruleset: "osu", year: 2026, data: wrapped(), now: NOW });
    await createSession(db, {
      id: `s${userId}`,
      userId,
      accessTokenEnc: "a",
      refreshTokenEnc: "r",
      accessExpiresAt: NOW,
      expiresAt: NOW,
    });
    await touchTrackedUser(db, userId, "osu", NOW);
    await insertSnapshot(db, {
      userId,
      ruleset: "osu",
      date: "2026-12-10",
      pp: 1,
      globalRank: null,
      countryRank: null,
      playCount: 1,
      accuracy: 1,
      playTime: 1,
    });
    await upsertVisitorMetrics(
      db,
      { userId, ruleset: "osu", year: 2026 },
      { plays: 1, hours: 1, newTop200: 1, medals: 1 },
    );
    await setPublished(db, { userId, ruleset: "osu", year: 2026 }, true);
    await sealCapsule(
      db,
      { userId, ruleset: "osu", year: 2026 },
      { goals: ["Ранг выше #10 000"], locale: "ru", consentVersion: "test" },
      NOW,
    );
  }

  async function usersIn(table: string): Promise<number[]> {
    const rows = await db.query<{ user_id: number }>(`SELECT user_id FROM ${table}`);
    return rows.map((r) => Number(r.user_id)).sort();
  }

  it("стирает игрока из всех таблиц и не трогает других", async () => {
    await seedUser(1);
    await seedUser(2);
    await deleteAllUserData(db, 1);
    await deleteAllUserData(db, 1);
    for (const table of USER_TABLES) expect(await usersIn(table), table).toEqual([2]);
  });

  it("сбой на третьей таблице: не удаляется ничего (одна транзакция)", async () => {
    await seedUser(1);
    // Та же база, но третий DELETE транзакции падает.
    const broken: Db = {
      query: (text, params) => db.query(text, params),
      transaction: (statements) =>
        db.transaction(
          statements.map((st, i) => (i === 2 ? { text: "DELETE FROM no_such_table" } : st)),
        ),
    };
    await expect(deleteAllUserData(broken, 1)).rejects.toThrow();
    for (const table of USER_TABLES) expect(await usersIn(table), table).toEqual([1]);
  });
});

describe("Db.transaction (pg-mem)", () => {
  it("выполняет всё или откатывает всё", async () => {
    await touchTrackedUser(db, 5, "osu", NOW);
    await db.transaction([{ text: "DELETE FROM tracked_users WHERE user_id = $1", params: [5] }]);
    expect(await db.query("SELECT * FROM tracked_users")).toEqual([]);
    await touchTrackedUser(db, 6, "osu", NOW);
    await expect(
      db.transaction([
        { text: "DELETE FROM tracked_users WHERE user_id = $1", params: [6] },
        { text: "SELECT broken syntax here" },
      ]),
    ).rejects.toThrow();
    expect(await db.query("SELECT user_id FROM tracked_users")).toHaveLength(1);
  });
});

describe("purgeInactiveUsers", () => {
  const DAY = 24 * HOUR;
  it("стирает только тех, кто не заходил дольше срока и без живой сессии", async () => {
    const old = new Date(NOW.getTime() - 400 * DAY);
    await touchTrackedUser(db, 1, "osu", old); // давно не заходил
    await touchTrackedUser(db, 2, "osu", new Date(NOW.getTime() - 10 * DAY)); // активный
    await touchTrackedUser(db, 3, "osu", old); // давно, но сессия жива
    await createSession(db, {
      id: "s3",
      userId: 3,
      accessTokenEnc: "a",
      refreshTokenEnc: "r",
      accessExpiresAt: NOW,
      expiresAt: new Date(NOW.getTime() + DAY),
    });
    await insertSnapshot(db, {
      userId: 1,
      ruleset: "osu",
      date: "2025-11-01",
      pp: 1,
      globalRank: null,
      countryRank: null,
      playCount: 1,
      accuracy: 1,
      playTime: 1,
    });
    expect(await purgeInactiveUsers(db, NOW, 365)).toBe(1);
    const tracked = await db.query<{ user_id: number }>(
      `SELECT user_id FROM tracked_users ORDER BY user_id`,
    );
    expect(tracked.map((r) => Number(r.user_id))).toEqual([2, 3]);
    expect(await db.query(`SELECT 1 FROM stat_snapshots WHERE user_id = 1`)).toEqual([]);
  });
});
