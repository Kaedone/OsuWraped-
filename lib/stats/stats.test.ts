import { describe, expect, it } from "vitest";
import { contractProblems } from "@/types";
import { buildWrapped } from "./build";
import { neededUserIds } from "./blocks";
import { displayMods, modComboKey, speedMultiplier } from "./mods";
import { archetypeTraits, pickArchetype } from "./archetypes";
import { input, me, months, score, stats } from "./test-data";

const mods = (...a: string[]) => a.map((acronym) => ({ acronym }));

describe("моды", () => {
  it("без CL, NC→DT, PF→SD, канонический порядок", () => {
    expect(modComboKey(mods("CL", "DT", "HD"))).toBe("DTHD");
    expect(modComboKey(mods("HD", "NC"))).toBe("DTHD");
    expect(modComboKey(mods("PF", "HR"))).toBe("HRSD");
    expect(modComboKey(mods("CL"))).toBe("");
    expect(modComboKey(mods("DT", "NC"))).toBe("DT");
  });
  it("для показа NC остаётся, CL убирается", () => {
    expect(displayMods(mods("HD", "NC", "CL"))).toEqual(["NC", "HD"]);
  });
  it("скорость: DT 1.5, HT 0.75, своя у lazer", () => {
    expect(speedMultiplier(mods("DT"))).toBe(1.5);
    expect(speedMultiplier(mods("HT"))).toBe(0.75);
    expect(speedMultiplier([{ acronym: "DT", settings: { speed_change: 1.3 } }])).toBe(1.3);
    expect(speedMultiplier([])).toBe(1);
  });
});

describe("buildWrapped: обычный игрок", () => {
  const d = buildWrapped(input());

  it("проходит инварианты контракта", () => {
    expect(contractProblems(d)).toEqual([]);
  });

  it("игры за год по месяцам и сравнение с прошлым годом", () => {
    expect(d.plays?.byMonth).toEqual([300, 0, 0, 0, 0, 0, 900, 0, 0, 0, 400, 0]);
    expect(d.plays?.total).toBe(1600);
    expect(d.plays?.previousYearTotal).toBe(1000);
    expect(d.plays?.changePercent).toBe(60);
    expect(d.plays?.peakMonth).toBe(6);
    expect(d.plays?.currentMonthPartial).toBe(true);
    expect(d.plays?.rulesetShare).toBe(1);
  });

  it("часы = игры × доля режима × сек на игру", () => {
    // 1600 игр × 120 с = 53,3 ч
    expect(d.hours?.value).toBe(53);
  });

  it("топ-плей года и новые топы", () => {
    expect(d.topPlays?.best.pp).toBe(400);
    expect(d.topPlays?.best.mods).toEqual(["DT", "HD"]);
    expect(d.topPlays?.newInTop200).toBe(3);
    expect(d.topPlays?.topCount).toBe(4);
    expect(d.topPlays?.favouriteMods[0]).toEqual({ combo: "DTHD", share: 0.667 });
    expect(d.topPlays?.best.map.previewUrl.startsWith("https://b.ppy.sh/")).toBe(true);
  });

  it("самая играемая карта только своего режима", () => {
    expect(d.mostPlayed?.count).toBe(30);
  });

  it("ранг: 90 дней, изменение, пик в году, топ N%", () => {
    expect(d.rank?.history90).toHaveLength(90);
    expect(d.rank?.change90).toBe(20000 - 21000);
    expect(d.rank?.peak?.inYear).toBe(true);
    expect(d.rank?.topPercent).toBe(0.6);
  });

  it("медали года с названиями из каталога", () => {
    expect(d.medals?.countInYear).toBe(1);
    expect(d.medals?.rarest[0].name).toBe("500 Combo");
    expect(d.medals?.rarest[0].achievedPercent).toBe(17.13);
  });

  it("запасные факты", () => {
    expect(d.extras.replaysWatchedInYear).toBe(7);
    expect(d.extras.firstPlaces).toBe(2);
  });

  it("музыка: превью топ-плея года", () => {
    expect(d.soundtrack?.beatmapsetId).toBe(d.topPlays?.best.map.beatmapsetId);
  });

  it("плейлист: превью года по убыванию pp, без повторов мапсетов", () => {
    expect(d.playlist?.length).toBeGreaterThan(0);
    expect(d.playlist?.[0].beatmapsetId).toBe(d.topPlays?.best.map.beatmapsetId);
  });

  it("сравнения пустые до T13", () => {
    expect(d.plays?.comparison).toBeNull();
  });
});

describe("плейлист сторис", () => {
  it("не больше 12, по pp, повтор мапсета берём один раз", () => {
    const best = Array.from({ length: 16 }, (_, i) =>
      score({ pp: 500 - i * 10, date: "2026-05-01T00:00:00Z" }),
    );
    // Вторая сложность того же мапсета, что и лучший скор.
    best[1] = { ...best[1], beatmapset: best[0].beatmapset };
    const d = buildWrapped(input({ best }));
    const ids = d.playlist!.map((t) => t.beatmapsetId);
    expect(ids).toHaveLength(12);
    expect(new Set(ids).size).toBe(12);
    expect(ids[0]).toBe(best[0].beatmapset.id);
    expect(ids).not.toContain(best[1].beatmap.beatmapset_id);
    expect(ids[1]).toBe(best[2].beatmapset.id);
    expect(contractProblems(d)).toEqual([]);
  });

  it("карта артиста года попадает в плейлист, даже если она ниже 12-й по pp", () => {
    const best = Array.from({ length: 16 }, (_, i) =>
      score({
        pp: 500 - i * 10,
        date: "2026-05-01T00:00:00Z",
        artist: i >= 13 ? "Fav" : undefined,
      }),
    );
    const d = buildWrapped(input({ best }));
    expect(d.favourites?.artist?.name).toBe("Fav");
    const ids = d.playlist!.map((t) => t.beatmapsetId);
    expect(ids).toHaveLength(12);
    expect(ids).toContain(best[13].beatmapset.id);
    expect(contractProblems(d)).toEqual([]);
  });

  it("короткая версия: плейлист пустой", () => {
    const d = buildWrapped(input({ me: me({ monthly_playcounts: [] }) }));
    expect(d.playlist).toEqual([]);
  });
});

describe("пороги пустых данных", () => {
  it("< 50 игр: короткая версия (интро, игры, капсула, итог)", () => {
    const d = buildWrapped(
      input({
        me: me({
          join_date: "2026-10-01T00:00:00Z",
          monthly_playcounts: months({ "2026-10": 12, "2026-11": 25 }),
        }),
      }),
    );
    expect(d.isShortVersion).toBe(true);
    expect(d.slides).toEqual(["intro", "plays", "capsule", "summary"]);
    expect(d.plays?.previousYearTotal).toBeNull();
    expect(d.plays?.changePercent).toBeNull();
    expect(d.topPlays).toBeNull();
    expect(contractProblems(d)).toEqual([]);
  });

  it("0 игр: только интро, капсула и итог", () => {
    const d = buildWrapped(input({ me: me({ monthly_playcounts: [] }) }));
    expect(d.slides).toEqual(["intro", "capsule", "summary"]);
    expect(d.plays).toBeNull();
    expect(contractProblems(d)).toEqual([]);
  });

  it("нет скоров года: прячем 5, 6, 7, 9, 12", () => {
    const d = buildWrapped(input({ best: [score({ pp: 100, date: "2024-01-01T00:00:00Z" })] }));
    for (const s of ["topPlay", "newTopPlays", "mods", "favourites", "archetype"] as const)
      expect(d.slides).not.toContain(s);
    expect(d.slides).toContain("mostPlayed");
    expect(d.soundtrack?.beatmapsetId).toBe(d.mostPlayed?.map.beatmapsetId);
    expect(contractProblems(d)).toEqual([]);
  });

  it("без ранга: прячем 10", () => {
    const d = buildWrapped(
      input({
        me: me({ statistics: stats({ is_ranked: false, global_rank: null }), rank_history: null }),
      }),
    );
    expect(d.rank).toBeNull();
    expect(d.slides).not.toContain("rank");
    const zeros = buildWrapped(
      input({ me: me({ rank_history: { mode: "osu", data: new Array(90).fill(0) } }) }),
    );
    expect(zeros.rank).toBeNull();
  });

  it("нет медалей года: прячем 11", () => {
    const d = buildWrapped(input({ me: me({ user_achievements: [] }) }));
    expect(d.medals).toBeNull();
    expect(d.slides).not.toContain("medals");
  });
});

describe("смешанные режимы", () => {
  it("доля режима в общем плейкаунте и часы только за свой режим", () => {
    const osu = stats({ play_count: 3000, play_time: 3000 * 100 });
    const mania = stats({ play_count: 7000 });
    const d = buildWrapped(
      input({ me: me({ statistics: osu, statistics_rulesets: { osu, mania } }) }),
    );
    expect(d.plays?.rulesetShare).toBe(0.3);
    // 1600 × 0,3 × 100 с = 13,3 ч
    expect(d.hours?.value).toBe(13);
  });

  it("режим — параметр: для taiko берутся скоры и карты taiko", () => {
    const d = buildWrapped(
      input({
        ruleset: "taiko",
        best: [score({ pp: 200, date: "2026-03-01T00:00:00Z", mode: "taiko" })],
      }),
    );
    expect(d.ruleset).toBe("taiko");
    expect(d.mostPlayed?.count).toBe(50);
    expect(d.topPlays?.best.pp).toBe(200);
  });
});

describe("любимые маппер и артист", () => {
  const guest = { id: 777, name: "Guesty", guest: true };
  const best = [
    score({ pp: 300, date: "2026-01-01T00:00:00Z", mapper: guest, artist: "xi" }),
    score({ pp: 290, date: "2026-02-01T00:00:00Z", mapper: guest, artist: "XI" }),
    score({ pp: 280, date: "2026-03-01T00:00:00Z", artist: "Camellia" }),
  ];

  it("ники гостей запрашиваются отдельно", () => {
    expect(neededUserIds(input({ best }))).toEqual([777]);
  });

  it("с ником гостя маппер года = гость; артист без учёта регистра", () => {
    const d = buildWrapped(input({ best, userNames: { 777: "Guesty" } }));
    expect(d.favourites?.mapper).toEqual({ userId: 777, name: "Guesty", count: 2 });
    expect(d.favourites?.artist?.count).toBe(2);
  });

  it("ник гостя не запрошен: маппера не показываем, артист остаётся", () => {
    const d = buildWrapped(input({ best }));
    expect(d.favourites?.mapper).toBeNull();
    expect(d.favourites?.artist?.name).toBe("xi");
  });

  it("одна карта не делает любимым", () => {
    const d = buildWrapped(input({ best: best.slice(2) }));
    expect(d.favourites).toBeNull();
  });
});

describe("архетипы", () => {
  it("DT и высокий BPM → speed-demon", () => {
    const s = Array.from({ length: 5 }, () =>
      score({ pp: 100, date: "2026-01-01T00:00:00Z", mods: ["DT"], bpm: 180 }),
    );
    const a = pickArchetype("osu", archetypeTraits(s, [100, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 100]));
    expect(a?.id).toBe("speedDemon");
    expect(a?.traits).toEqual([
      { key: "dtShare", value: 1 },
      { key: "avgBpm", value: 270 },
    ]);
  });

  it("мало скоров → нет архетипа", () => {
    const s = [score({ pp: 100, date: "2026-01-01T00:00:00Z" })];
    expect(pickArchetype("osu", archetypeTraits(s, []))).toBeNull();
  });

  it("ничего не выделяется → explorer", () => {
    const s = Array.from({ length: 4 }, (_, i) =>
      score({
        pp: 100,
        date: "2026-01-01T00:00:00Z",
        mods: [["HD"], ["HR"], ["DT"], []][i],
        bpm: 180,
      }),
    );
    const flat = new Array(12).fill(100);
    expect(pickArchetype("osu", archetypeTraits(s, flat))?.id).toBe("explorer");
  });
});
