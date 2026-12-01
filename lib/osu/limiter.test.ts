import { describe, expect, it } from "vitest";
import { createLimiter } from "./limiter";

function fakeClock() {
  let t = 0;
  return {
    now: () => t,
    sleep: async (ms: number) => {
      t += ms;
    },
  };
}

describe("createLimiter", () => {
  it("пускает не чаще одного запроса в интервал и по порядку", async () => {
    const clock = fakeClock();
    const limiter = createLimiter({ intervalMs: 1000, ...clock });
    const starts: number[] = [];
    await Promise.all(
      [1, 2, 3].map((n) =>
        limiter.schedule(async () => {
          starts.push(clock.now());
          return n;
        }),
      ),
    );
    expect(starts).toEqual([0, 1000, 2000]);
  });

  it("ошибка одного запроса не ломает очередь", async () => {
    const limiter = createLimiter({ intervalMs: 1, ...fakeClock() });
    const failed = limiter.schedule(async () => {
      throw new Error("boom");
    });
    await expect(failed).rejects.toThrow("boom");
    await expect(limiter.schedule(async () => "ok")).resolves.toBe("ok");
  });

  it("pauseFor сдвигает следующий слот", async () => {
    const clock = fakeClock();
    const limiter = createLimiter({ intervalMs: 1000, ...clock });
    await limiter.schedule(async () => null);
    limiter.pauseFor(5000);
    const start = await limiter.schedule(async () => clock.now());
    expect(start).toBe(5000);
  });
});
