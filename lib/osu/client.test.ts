import { describe, expect, it, vi } from "vitest";
import { buildUrl, createOsuClient, parseRetryAfter } from "./client";
import { OsuApiError } from "./errors";
import { createLimiter } from "./limiter";

const noWait = { sleep: async () => {}, limiter: createLimiter({ intervalMs: 0 }) };

function respond(status: number, body: unknown = {}, headers: Record<string, string> = {}) {
  return new Response(JSON.stringify(body), { status, headers });
}

describe("buildUrl", () => {
  it("кладёт массивы как ids[] и пропускает undefined", () => {
    expect(buildUrl("/users", { ids: [1, 2], mode: "osu", x: undefined })).toBe(
      "https://osu.ppy.sh/api/v2/users?ids%5B%5D=1&ids%5B%5D=2&mode=osu",
    );
  });
});

describe("parseRetryAfter", () => {
  it("понимает секунды и дату", () => {
    expect(parseRetryAfter("3")).toBe(3000);
    expect(parseRetryAfter(new Date(10_000).toUTCString(), 4000)).toBe(6000);
    expect(parseRetryAfter(null)).toBe(2000);
  });
});

describe("createOsuClient", () => {
  it("шлёт токен и заголовок версии API", async () => {
    const fetchImpl = vi.fn(async () => respond(200, { ok: 1 }));
    const client = createOsuClient({ getToken: async () => "T", fetchImpl, ...noWait });
    await expect(client.get("/me/osu")).resolves.toEqual({ ok: 1 });
    const [url, init] = fetchImpl.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe("https://osu.ppy.sh/api/v2/me/osu");
    expect(init.headers).toMatchObject({ Authorization: "Bearer T", "x-api-version": "20240529" });
  });

  it("повторяет 429 после Retry-After через ограничитель", async () => {
    const limiter = createLimiter({ intervalMs: 0 });
    const pause = vi.spyOn(limiter, "pauseFor");
    const fetchImpl = vi
      .fn()
      .mockResolvedValueOnce(respond(429, {}, { "Retry-After": "0" }))
      .mockResolvedValueOnce(respond(200, [1]));
    const client = createOsuClient({ getToken: async () => "T", fetchImpl, limiter });
    await expect(client.get("/x")).resolves.toEqual([1]);
    expect(pause).toHaveBeenCalledWith(0);
    expect(fetchImpl).toHaveBeenCalledTimes(2);
  });

  it("слишком долгий Retry-After сразу отдаёт «недоступен»", async () => {
    const fetchImpl = vi.fn(async () => respond(429, {}, { "Retry-After": "120" }));
    const client = createOsuClient({ getToken: async () => "T", fetchImpl, ...noWait });
    const err = await client.get("/x").catch((e) => e);
    expect(err).toBeInstanceOf(OsuApiError);
    expect((err as OsuApiError).isUnavailable).toBe(true);
    expect(fetchImpl).toHaveBeenCalledTimes(1);
  });

  it("повторяет 5xx и сдаётся после maxRetries", async () => {
    const fetchImpl = vi.fn(async () => respond(502));
    const client = createOsuClient({
      getToken: async () => "T",
      fetchImpl,
      maxRetries: 2,
      ...noWait,
    });
    await expect(client.get("/x")).rejects.toMatchObject({ status: 502 });
    expect(fetchImpl).toHaveBeenCalledTimes(3);
  });

  it("на 401 один раз обновляет токен", async () => {
    const fetchImpl = vi
      .fn()
      .mockResolvedValueOnce(respond(401))
      .mockResolvedValueOnce(respond(200, { ok: true }));
    const onUnauthorized = vi.fn(async () => "NEW");
    const client = createOsuClient({
      getToken: async () => "OLD",
      onUnauthorized,
      fetchImpl,
      ...noWait,
    });
    await expect(client.get("/x")).resolves.toEqual({ ok: true });
    const init = fetchImpl.mock.calls[1][1] as RequestInit;
    expect(init.headers).toMatchObject({ Authorization: "Bearer NEW" });
    expect(onUnauthorized).toHaveBeenCalledTimes(1);
  });

  it("401 без обновления уходит наружу", async () => {
    const fetchImpl = vi.fn(async () => respond(401));
    const client = createOsuClient({
      getToken: async () => "T",
      onUnauthorized: async () => null,
      fetchImpl,
      ...noWait,
    });
    const err = (await client.get("/x").catch((e) => e)) as OsuApiError;
    expect(err.isUnauthorized).toBe(true);
  });

  it("сетевая ошибка после повторов становится status 0", async () => {
    const fetchImpl = vi.fn(async () => {
      throw new TypeError("fetch failed");
    });
    const client = createOsuClient({
      getToken: async () => "T",
      fetchImpl,
      maxRetries: 1,
      ...noWait,
    });
    await expect(client.get("/x")).rejects.toMatchObject({ status: 0 });
    expect(fetchImpl).toHaveBeenCalledTimes(2);
  });
});
