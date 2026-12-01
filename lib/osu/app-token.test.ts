import { describe, expect, it, vi } from "vitest";
import { createAppTokenSource } from "./app-token";

describe("createAppTokenSource", () => {
  it("кэширует токен и делает один запрос на параллельные вызовы", async () => {
    let n = 0;
    const fetchImpl = vi.fn(
      async () => new Response(JSON.stringify({ access_token: `t${++n}`, expires_in: 86400 })),
    );
    let t = 0;
    const src = createAppTokenSource({
      clientId: "1",
      clientSecret: "s",
      fetchImpl,
      now: () => t,
    });
    const [a, b] = await Promise.all([src.get(), src.get()]);
    expect([a, b]).toEqual(["t1", "t1"]);
    expect(fetchImpl).toHaveBeenCalledTimes(1);
    const body = (fetchImpl.mock.calls[0] as unknown as [string, RequestInit])[1].body;
    expect(String(body)).toContain("grant_type=client_credentials");

    t = 86_400_000; // истёк
    await expect(src.get()).resolves.toBe("t2");
    await expect(src.refresh()).resolves.toBe("t3");
  });

  it("ошибка получения токена не застревает в кэше", async () => {
    const fetchImpl = vi
      .fn()
      .mockResolvedValueOnce(new Response("no", { status: 401 }))
      .mockResolvedValueOnce(new Response(JSON.stringify({ access_token: "ok", expires_in: 60 })));
    const src = createAppTokenSource({ clientId: "1", clientSecret: "s", fetchImpl });
    await expect(src.get()).rejects.toMatchObject({ status: 401 });
    await expect(src.get()).resolves.toBe("ok");
  });
});
