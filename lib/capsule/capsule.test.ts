import { beforeEach, describe, expect, it } from "vitest";
import { CAPSULE_CONSENT_VERSION, getCapsuleConsent } from "@/i18n/legal";
import type { Db } from "@/lib/db/client";
import { deleteAllUserData } from "@/lib/db/erase";
import { getCapsule } from "@/lib/db/capsules";
import { createTestDb } from "@/lib/db/test-db";
import {
  CAPSULE_OPENS_AT,
  cleanGoals,
  discardMyCapsule,
  sealMyCapsule,
  viewMyCapsule,
} from "./index";

const NOW = new Date("2026-12-02T12:00:00Z");
const KEY = { userId: 7, ruleset: "osu" as const, year: 2026 };

let db: Db;
beforeEach(async () => {
  db = await createTestDb();
});

describe("cleanGoals", () => {
  it("чистит пробелы, пустые строки и повторы", () => {
    expect(cleanGoals(["  Ранг   выше #10 000 ", "", "Ранг выше #10 000", "FC на 7*"])).toEqual([
      "Ранг выше #10 000",
      "FC на 7*",
    ]);
  });
  it("вырезает управляющие символы", () => {
    expect(cleanGoals(["a\u0000b‮c\nd"])).toEqual(["a b c d"]);
  });
  it("отказывает: пусто, больше трёх, слишком длинно, не строки", () => {
    expect(cleanGoals([])).toBeNull();
    expect(cleanGoals(["", "  "])).toBeNull();
    expect(cleanGoals(["1", "2", "3", "4"])).toBeNull();
    expect(cleanGoals(["я".repeat(81)])).toBeNull();
    expect(cleanGoals(["я".repeat(80)])).toEqual(["я".repeat(80)]);
    expect(cleanGoals([1])).toBeNull();
    expect(cleanGoals("goal")).toBeNull();
  });
});

describe("капсула времени", () => {
  it("без согласия не запечатывается", async () => {
    const r = await sealMyCapsule(db, KEY, {
      goals: ["x"],
      locale: "ru",
      consent: false,
      now: NOW,
    });
    expect(r.kind).toBe("consent_required");
    expect(await getCapsule(db, KEY)).toBeNull();
  });

  it("запечатывается один раз, хранит редакцию согласия", async () => {
    const r = await sealMyCapsule(db, KEY, {
      goals: ["Ранг выше #10 000", "5 000 карт"],
      locale: "ru",
      consent: true,
      now: NOW,
    });
    expect(r.kind).toBe("ok");
    const c = await getCapsule(db, KEY);
    expect(c?.goals).toEqual(["Ранг выше #10 000", "5 000 карт"]);
    expect(c?.consentVersion).toBe(CAPSULE_CONSENT_VERSION);
    expect(c?.sealedAt.toISOString()).toBe(NOW.toISOString());
    const again = await sealMyCapsule(db, KEY, {
      goals: ["другое"],
      locale: "ru",
      consent: true,
      now: NOW,
    });
    expect(again.kind).toBe("already_sealed");
    expect((await getCapsule(db, KEY))?.goals[0]).toBe("Ранг выше #10 000");
  });

  it("до вскрытия текст не отдаётся даже владельцу, после вскрытия отдаётся", async () => {
    await sealMyCapsule(db, KEY, { goals: ["цель"], locale: "en", consent: true, now: NOW });
    const before = await viewMyCapsule(db, KEY, new Date("2027-12-19T23:59:59Z"));
    expect(before).toMatchObject({ sealed: true, open: false, goals: null });
    const after = await viewMyCapsule(db, KEY, CAPSULE_OPENS_AT);
    expect(after).toMatchObject({ sealed: true, open: true, goals: ["цель"] });
  });

  it("достать и удалить; удаление всех данных тоже стирает капсулу", async () => {
    await sealMyCapsule(db, KEY, { goals: ["a"], locale: "ru", consent: true, now: NOW });
    await discardMyCapsule(db, KEY);
    expect(await getCapsule(db, KEY)).toBeNull();
    await sealMyCapsule(db, KEY, { goals: ["b"], locale: "ru", consent: true, now: NOW });
    await deleteAllUserData(db, KEY.userId);
    expect(await getCapsule(db, KEY)).toBeNull();
  });

  it("текст согласия без пустых подстановок на обоих языках", () => {
    for (const locale of ["ru", "en"] as const) {
      const text = getCapsuleConsent(locale, {
        name: "Оператор",
        email: "a@b.c",
        site: "example.app",
        db: "Neon",
        username: "player",
        year: 2026,
      });
      const all = JSON.stringify(text);
      expect(all).not.toMatch(/\{[a-z]+\}/);
      expect(all).toContain("365");
      expect(all).toContain("player");
    }
  });
});
