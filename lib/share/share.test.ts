import { beforeEach, describe, expect, it } from "vitest";
import { summaryStats } from "@/components/slides/summary-stats";
import { putCachedWrapped } from "@/lib/db/cache";
import type { Db } from "@/lib/db/client";
import { deleteAllUserData, purgeInactiveUsers } from "@/lib/db/erase";
import { touchTrackedUser } from "@/lib/db/tracking";
import { SHARE_CONSENT_VERSION, getShareConsent } from "@/i18n/legal";
import { createTestDb } from "@/lib/db/test-db";
import { CALC_VERSION } from "@/lib/stats";
import { allMocks } from "@/mocks/wrapped";
import type { WrappedData } from "@/types/wrapped";
import {
  cardSnapshot,
  getMyShare,
  isShareToken,
  needsConsent,
  loadShared,
  newShareToken,
  shareMyYear,
  unshareMyYear,
  type ShareKey,
} from "./index";

const NOW = new Date("2026-12-02T12:00:00Z");
const KEY = { userId: 7, ruleset: "osu" as const, year: 2026 };
const mocks = Object.entries(allMocks) as [string, WrappedData][];

let db: Db;
beforeEach(async () => {
  db = await createTestDb();
});

async function cache(data: WrappedData, userId = KEY.userId) {
  await putCachedWrapped(db, {
    ...KEY,
    userId,
    data: { ...data, calcVersion: CALC_VERSION },
    now: NOW,
  });
}

/** Публикация с согласием: возвращает карточку или null. */
async function publish(locale: string, key: ShareKey = KEY) {
  const r = await shareMyYear(db, key, { locale, consent: true, now: NOW });
  return r.kind === "ok" ? r.share : null;
}

describe("cardSnapshot", () => {
  it.each(mocks)("%s: карточка показывает то же самое", (_, data) => {
    const snap = cardSnapshot(data);
    for (const locale of ["ru", "en"] as const) {
      expect(summaryStats(snap, locale)).toEqual(summaryStats(data, locale));
    }
    expect(snap.user.username).toBe(data.user.username);
    expect(snap.user.avatarUrl).toBe(data.user.avatarUrl);
  });

  it.each(mocks)("%s: лишнего в публичную копию не попадает", (_, data) => {
    const snap = cardSnapshot(data);
    expect(snap.user.id).toBe(0);
    expect(snap.plays?.byMonth ?? []).toEqual([]);
    expect(snap.rank?.history90 ?? []).toEqual([]);
    expect(snap.medals?.rarest ?? []).toEqual([]);
    expect(snap.soundtrack).toBeNull();
    expect(snap.playlist).toBeUndefined();
    const json = JSON.stringify(snap);
    expect(json).not.toContain('"comparison":{');
    expect(json.length).toBeLessThan(JSON.stringify(data).length);
  });
});

describe("токены", () => {
  it("случайные, 22 символа base64url", () => {
    const a = newShareToken();
    expect(isShareToken(a)).toBe(true);
    expect(newShareToken()).not.toBe(a);
    expect(isShareToken("short")).toBe(false);
    expect(isShareToken("../../etc/passwd/aaaaaa")).toBe(false);
  });
});

describe("публикация", () => {
  it("без собранного итога ссылки нет", async () => {
    expect(await shareMyYear(db, KEY, { locale: "ru", consent: true, now: NOW })).toEqual({
      kind: "not_ready",
    });
  });

  it("включить, открыть по токену, повторно включить, выключить", async () => {
    await cache(allMocks.mockTopPlayer);
    const first = await publish("ru");
    expect(first && isShareToken(first.token)).toBe(true);

    const opened = await loadShared(db, first!.token);
    expect(opened?.card.user.username).toBe(allMocks.mockTopPlayer.user.username);
    expect(opened?.locale).toBe("ru");

    // Повторная публикация оставляет ту же ссылку.
    // Обновить снимок включённой ссылки можно без повторного согласия.
    const r = await shareMyYear(db, KEY, { locale: "en", now: NOW });
    const again = r.kind === "ok" ? r.share : null;
    expect(again?.token).toBe(first!.token);
    expect((await loadShared(db, first!.token))?.locale).toBe("en");

    await unshareMyYear(db, KEY);
    expect(await loadShared(db, first!.token)).toBeNull();
    expect(await getMyShare(db, KEY)).toBeNull();

    // После выключения новая публикация даёт новую ссылку.
    const fresh = await publish("ru");
    expect(fresh?.token).not.toBe(first!.token);
  });

  it("публикуется только свой итог, чужой не трогается", async () => {
    await cache(allMocks.mockTopPlayer, 7);
    await cache(allMocks.mockNewbie, 8);
    const mine = await publish("ru");
    expect(mine?.card.user.username).toBe(allMocks.mockTopPlayer.user.username);
    expect(await getMyShare(db, { ...KEY, userId: 8 })).toBeNull();
  });

  it("«удалить мои данные» стирает и ссылку", async () => {
    await cache(allMocks.mockTopPlayer);
    const share = await publish("ru");
    await deleteAllUserData(db, KEY.userId);
    expect(await loadShared(db, share!.token)).toBeNull();
    // Строки нет вовсе: ни токена, ни снимка карточки, ни языка.
    expect(await db.query(`SELECT * FROM published WHERE user_id = $1`, [KEY.userId])).toEqual([]);
  });

  it("ссылка стирается и при чистке неактивных игроков", async () => {
    await cache(allMocks.mockTopPlayer);
    const share = await publish("ru");
    await touchTrackedUser(db, KEY.userId, KEY.ruleset, new Date("2025-01-01T00:00:00Z"));
    expect(await purgeInactiveUsers(db, NOW, 365)).toBe(1);
    expect(await loadShared(db, share!.token)).toBeNull();
    expect(await db.query(`SELECT * FROM published WHERE user_id = $1`, [KEY.userId])).toEqual([]);
  });

  it("мусорный токен не идёт в базу", async () => {
    expect(await loadShared(db, "nope")).toBeNull();
  });
});

describe("согласие на распространение (152-ФЗ ст. 10.1)", () => {
  it("без согласия ссылка не включается", async () => {
    await cache(allMocks.mockTopPlayer);
    expect(await shareMyYear(db, KEY, { locale: "ru", now: NOW })).toEqual({
      kind: "consent_required",
    });
    expect(await getMyShare(db, KEY)).toBeNull();
    expect(needsConsent(null)).toBe(true);
  });

  it("с согласием записываются дата и редакция текста", async () => {
    await cache(allMocks.mockTopPlayer);
    const share = await publish("ru");
    expect(share?.consentAt.toISOString()).toBe(NOW.toISOString());
    expect(share?.consentVersion).toBe(SHARE_CONSENT_VERSION);
    expect(needsConsent(share)).toBe(false);
  });

  it("после выключения согласие спрашивается снова", async () => {
    await cache(allMocks.mockTopPlayer);
    await publish("ru");
    await unshareMyYear(db, KEY);
    expect((await shareMyYear(db, KEY, { locale: "ru", now: NOW })).kind).toBe("consent_required");
  });

  it("согласие на старую редакцию не считается", async () => {
    await cache(allMocks.mockTopPlayer);
    const share = await publish("ru");
    await db.query(`UPDATE published SET consent_version = 'old' WHERE user_id = $1`, [KEY.userId]);
    expect(needsConsent(await getMyShare(db, KEY))).toBe(true);
    expect((await shareMyYear(db, KEY, { locale: "ru", now: NOW })).kind).toBe("consent_required");
    // Ссылка, на которую уже согласились, продолжает работать, пока игрок её не выключит.
    expect(await loadShared(db, share!.token)).not.toBeNull();
  });

  it("строка без согласия публично не открывается", async () => {
    await cache(allMocks.mockTopPlayer);
    const share = await publish("ru");
    await db.query(
      `UPDATE published SET consent_at = NULL, consent_version = NULL WHERE user_id = $1`,
      [KEY.userId],
    );
    expect(await loadShared(db, share!.token)).toBeNull();
  });

  it.each(["ru", "en"] as const)("%s: текст согласия заполнен", (locale) => {
    const text = getShareConsent(locale, {
      name: "Operator",
      email: "op@example.com",
      site: "example.com",
      db: "Neon",
      username: "player",
      year: 2026,
    });
    expect(text.version).toBe(SHARE_CONSENT_VERSION);
    const all = JSON.stringify(text);
    for (const v of ["Operator", "op@example.com", "example.com", "player", "2026"]) {
      expect(all).toContain(v);
    }
    expect(all).not.toMatch(/\{(name|email|site|username|year|days)\}/);
  });
});
