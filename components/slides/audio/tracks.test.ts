import { describe, expect, it } from "vitest";
import { mockNewbie, mockTopPlayer } from "@/mocks/wrapped";
import { CROSSFADE_S, FANFARE, fadeGain, shouldStartLoopFade, trackForSlide } from "./tracks";

describe("музыка слайдов", () => {
  it("топ-плей и любимая карта играют свои превью, остальное общий трек", () => {
    const d = mockTopPlayer;
    expect(trackForSlide("topPlay", d)?.previewUrl).toBe(d.topPlays!.best.map.previewUrl);
    expect(trackForSlide("mostPlayed", d)?.previewUrl).toBe(d.mostPlayed!.map.previewUrl);
  });

  it("остальные слайды берут разные превью из плейлиста, без карт своих слайдов", () => {
    const d = mockTopPlayer;
    const fav = trackForSlide("favourites", d)!.beatmapsetId;
    const own = [d.topPlays!.best.map.beatmapsetId, d.mostPlayed!.map.beatmapsetId, fav];
    const special = ["topPlay", "mostPlayed", "favourites", "rank"];
    const rest = d.slides.filter((s) => !special.includes(s));
    const ids = rest.map((s) => trackForSlide(s, d)!.beatmapsetId);
    for (const id of ids) expect(own).not.toContain(id);
    const queue = d.playlist!.filter((t) => !own.includes(t.beatmapsetId)).length;
    // Соседние слайды никогда не играют одно и то же.
    for (let i = 1; i < ids.length; i++) if (queue > 1) expect(ids[i]).not.toBe(ids[i - 1]);
    expect(new Set(ids.slice(0, queue)).size).toBe(queue);
  });

  it("нет плейлиста (старый кэш) или он пуст: общий трек", () => {
    const old = { ...mockTopPlayer, playlist: undefined };
    expect(trackForSlide("intro", old)).toBe(old.soundtrack);
    expect(trackForSlide("archetype", { ...mockTopPlayer, playlist: [] })).toBe(
      mockTopPlayer.soundtrack,
    );
  });

  it("слайд ранга: фанфары", () => {
    expect(trackForSlide("rank", mockTopPlayer)).toBe(FANFARE);
  });

  it("любимое: карта артиста года, не та, что на топ-плее", () => {
    const d = mockTopPlayer;
    const t = trackForSlide("favourites", d)!;
    expect(t.artist).toBe(d.favourites!.artist!.name);
    expect(t.beatmapsetId).not.toBe(d.topPlays!.best.map.beatmapsetId);
  });

  it("без саундтрека тишина", () => {
    expect(trackForSlide("intro", mockNewbie)).toBeNull();
    expect(trackForSlide("topPlay", mockNewbie)).toBeNull();
  });
});

describe("цикл превью", () => {
  it("переход начинается за CROSSFADE_S до конца", () => {
    expect(shouldStartLoopFade(5, 10)).toBe(false);
    expect(shouldStartLoopFade(10 - CROSSFADE_S, 10)).toBe(true);
  });

  it("неизвестная или короткая длина: без перехода", () => {
    expect(shouldStartLoopFade(1, NaN)).toBe(false);
    expect(shouldStartLoopFade(1, Infinity)).toBe(false);
    expect(shouldStartLoopFade(1, 2)).toBe(false);
  });

  it("громкость: от 0 до 1 и обратно, в середине равная мощность", () => {
    expect(fadeGain(0, "in")).toBe(0);
    expect(fadeGain(CROSSFADE_S, "in")).toBe(1);
    expect(fadeGain(0, "out")).toBe(1);
    expect(fadeGain(99, "out")).toBeCloseTo(0);
    const mid = CROSSFADE_S / 2;
    expect(fadeGain(mid, "in") ** 2 + fadeGain(mid, "out") ** 2).toBeCloseTo(1);
  });
});
