import { beforeEach, describe, expect, it, vi } from "vitest";
import type { Db } from "@/lib/db/client";
import { createTestDb } from "@/lib/db/test-db";
import {
  ALERTS_PER_HOUR,
  ALERT_COOLDOWN_MS,
  purgeOldErrors,
  recordError,
  scrubMessage,
  scrubPath,
} from "./errors";
import { sendTelegram } from "./telegram";

const NOW = new Date("2026-12-10T12:00:00Z");
const at = (ms: number) => new Date(NOW.getTime() + ms);

describe("scrubPath", () => {
  it("drops query and hash, masks ids and share tokens", () => {
    expect(scrubPath("/year?lang=ru&token=abc")).toBe("/year");
    expect(scrubPath("/s/AbCd1234xyz/card?x=1")).toBe("/s/:token/card");
    expect(scrubPath("/api/users/123456/foo")).toBe("/api/users/:id/foo");
  });
});

describe("scrubMessage", () => {
  it("keeps the first line only and hides ids, emails, urls and tokens", () => {
    const msg = scrubMessage(
      "session user 12345678 != token user 87654321 for a@b.com at https://x.y/z?q=1\n at stack",
    );
    expect(msg).toBe("session user # != token user # for <email> at <url>");
    expect(scrubMessage("bad abcdefghijklmnopqrstuvwxyz0123")).toBe("bad <token>");
  });
  it("hides IPv4 addresses, with or without a port", () => {
    expect(scrubMessage("connect ECONNREFUSED 10.0.0.1:5432")).toBe("connect ECONNREFUSED <ip>");
    expect(scrubMessage("from 192.168.1.20 to 8.8.8.8: timeout")).toBe(
      "from <ip> to <ip>: timeout",
    );
    expect(scrubMessage("fetch http://10.0.0.1:3000/x failed")).toBe("fetch <url> failed");
  });
  it("hides IPv6 addresses", () => {
    // «::1:5432» сам по себе валидный IPv6, прячем целиком.
    expect(scrubMessage("connect ECONNREFUSED ::1:5432")).toBe("connect ECONNREFUSED <ip>");
    expect(scrubMessage("peer 2001:db8:85a3:0:0:8a2e:370:7334 reset")).toBe("peer <ip> reset");
    expect(scrubMessage("peer [2001:db8::1]:443 reset")).toBe("peer [<ip>]:443 reset");
    expect(scrubMessage("from fe80::1 and ::ffff:10.0.0.1")).toBe("from <ip> and <ip>");
    expect(scrubMessage("ENETUNREACH 2a00:1450:4001:82a::200e")).toBe("ENETUNREACH <ip>");
  });
  it("does not mistake other numbers for IPs", () => {
    expect(scrubMessage("Node v22.11.0 at 12:30:45, took 1.5s, 3 of 10")).toBe(
      "Node v22.11.0 at 12:30:45, took 1.5s, 3 of 10",
    );
    expect(scrubMessage("Foo::bar is not a function")).toBe("Foo::bar is not a function");
    expect(scrubMessage("bad value 999.1.1.1 or 1.2.3")).toBe("bad value 999.1.1.1 or 1.2.3");
  });
  it("truncates long messages", () => {
    expect(scrubMessage("x ".repeat(300)).length).toBeLessThanOrEqual(200);
  });
});

describe("recordError", () => {
  let db: Db;
  let notify: ReturnType<typeof vi.fn<(text: string) => Promise<void>>>;
  beforeEach(async () => {
    db = await createTestDb();
    notify = vi.fn(async () => undefined);
  });
  const report = (message = "boom", path = "/year?x=1") => ({
    kind: "render",
    path,
    error: new Error(message),
  });

  it("logs a new error and sends one alert without personal data", async () => {
    const sent = await recordError(
      { db, notify, now: NOW },
      report("fail for user 123456", "/year?token=secret"),
    );
    expect(sent).toBe(true);
    expect(notify).toHaveBeenCalledTimes(1);
    const text = notify.mock.calls[0][0];
    expect(text).toContain("/year");
    expect(text).not.toContain("secret");
    expect(text).not.toContain("123456");
    const rows = await db.query<{ path: string; message: string; count: number }>(
      `SELECT path, message, count FROM error_log`,
    );
    expect(rows).toEqual([{ path: "/year", message: "fail for user #", count: 1 }]);
  });

  it("groups the same error, counts it, and alerts once per cooldown", async () => {
    await recordError({ db, notify, now: NOW }, report());
    expect(await recordError({ db, notify, now: at(1000) }, report())).toBe(false);
    expect(notify).toHaveBeenCalledTimes(1);
    expect(await recordError({ db, notify, now: at(ALERT_COOLDOWN_MS + 1) }, report())).toBe(true);
    expect(notify).toHaveBeenCalledTimes(2);
    const [row] = await db.query<{ count: number }>(`SELECT count FROM error_log`);
    expect(row.count).toBe(3);
  });

  it("caps alerts per hour but still logs", async () => {
    for (let i = 0; i < ALERTS_PER_HOUR + 3; i++) {
      await recordError({ db, notify, now: at(i * 1000) }, report(`distinct ${i}`));
    }
    expect(notify).toHaveBeenCalledTimes(ALERTS_PER_HOUR);
    const [row] = await db.query<{ n: string }>(`SELECT count(*) AS n FROM error_log`);
    expect(Number(row.n)).toBe(ALERTS_PER_HOUR + 3);
  });

  it("works without notify and never throws on a broken db", async () => {
    expect(await recordError({ db, now: NOW }, report())).toBe(false);
    const broken = {
      query: async () => {
        throw new Error("db down");
      },
      transaction: async () => undefined,
    } as Db;
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    await expect(recordError({ db: broken, notify, now: NOW }, report())).resolves.toBe(false);
  });

  it("purges entries older than 30 days", async () => {
    await recordError({ db, now: at(-31 * 24 * 3600 * 1000) }, report("old"));
    await recordError({ db, now: NOW }, report("fresh"));
    expect(await purgeOldErrors(db, NOW)).toBe(1);
    const rows = await db.query<{ message: string }>(`SELECT message FROM error_log`);
    expect(rows).toEqual([{ message: "fresh" }]);
  });
});

describe("sendTelegram", () => {
  it("does nothing without token and chat", async () => {
    const fetchImpl = vi.fn();
    await sendTelegram("hi", { source: {}, fetchImpl: fetchImpl as unknown as typeof fetch });
    expect(fetchImpl).not.toHaveBeenCalled();
  });
  it("posts to the bot API and swallows failures", async () => {
    const urls: string[] = [];
    const fetchImpl = (async (url: string | URL | Request) => {
      urls.push(String(url));
      return new Response("{}", { status: 200 });
    }) as typeof fetch;
    const source = { TELEGRAM_BOT_TOKEN: "t0ken", TELEGRAM_CHAT_ID: "42" };
    await sendTelegram("hi", { source, fetchImpl });
    expect(urls).toHaveLength(1);
    expect(urls[0]).toContain("/bott0ken/sendMessage");
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    const failing = vi.fn(async () => {
      throw new Error("network");
    });
    await expect(
      sendTelegram("hi", { source, fetchImpl: failing as unknown as typeof fetch }),
    ).resolves.toBeUndefined();
  });
});
