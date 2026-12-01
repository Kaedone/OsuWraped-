import { describe, expect, it, vi } from "vitest";
import type { OsuClient } from "./client";
import { getBestScores, getUserStatistics, getUsers } from "./endpoints";
import { OsuApiError } from "./errors";

function fakeClient(handler: (path: string, query?: Record<string, unknown>) => unknown) {
  const get = vi.fn(async (path: string, query?: Record<string, unknown>) => handler(path, query));
  return { client: { get } as unknown as OsuClient, get };
}

describe("getBestScores", () => {
  it("берёт две страницы и передаёт режим", async () => {
    const { client, get } = fakeClient((_, q) =>
      Array.from({ length: 100 }, (_, i) => ({ id: Number(q!.offset) + i })),
    );
    const scores = await getBestScores(client, 7, "taiko");
    expect(scores).toHaveLength(200);
    expect(get).toHaveBeenCalledWith("/users/7/scores/best", {
      mode: "taiko",
      limit: 100,
      offset: 100,
    });
  });

  it("не просит вторую страницу, если первая неполная", async () => {
    const { client, get } = fakeClient(() => [{ id: 1 }]);
    expect(await getBestScores(client, 7, "osu")).toHaveLength(1);
    expect(get).toHaveBeenCalledTimes(1);
  });
});

describe("getUsers", () => {
  it("режет id пачками по 50 без повторов", async () => {
    const { client, get } = fakeClient((_, q) => ({
      users: (q!.ids as number[]).map((id) => ({ id })),
    }));
    const ids = [...Array.from({ length: 120 }, (_, i) => i), 1, 2];
    const users = await getUsers(client, ids);
    expect(users).toHaveLength(120);
    expect(get).toHaveBeenCalledTimes(3);
  });
});

describe("getUserStatistics", () => {
  it("404 превращает в null, остальные ошибки пробрасывает", async () => {
    const notFound = fakeClient((path) => {
      throw new OsuApiError(404, path);
    });
    await expect(getUserStatistics(notFound.client, 1, "osu")).resolves.toBeNull();

    const down = fakeClient((path) => {
      throw new OsuApiError(503, path);
    });
    await expect(getUserStatistics(down.client, 1, "osu")).rejects.toMatchObject({ status: 503 });

    const ok = fakeClient(() => ({ statistics: { pp: 1 } }));
    await expect(getUserStatistics(ok.client, 1, "mania")).resolves.toEqual({ pp: 1 });
    expect(ok.get).toHaveBeenCalledWith("/users/1/mania", { key: "id" });
  });
});
