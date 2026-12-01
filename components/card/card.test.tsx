import { describe, expect, it } from "vitest";
import { allMocks, mockNewbie, mockTopPlayer } from "@/mocks/wrapped";
import { isAllowedImageUrl } from "./images";
import { renderCard } from "./render";
import { cardStats } from "./ShareCard";
import { CARD_SIZES, type CardFormat } from "./theme";

/** Ширина и высота из заголовка PNG (IHDR). */
function pngSize(buf: Buffer) {
  expect(buf.subarray(1, 4).toString()).toBe("PNG");
  return { width: buf.readUInt32BE(16), height: buf.readUInt32BE(20) };
}

const noImages = async () => null;

describe("карточка: PNG", () => {
  for (const [name, data] of Object.entries(allMocks)) {
    for (const format of ["story", "og"] as CardFormat[]) {
      it(`${name} ${format}`, async () => {
        const res = await renderCard({
          data,
          locale: "ru",
          format,
          site: "example.test",
          fetchImage: noImages,
        });
        const buf = Buffer.from(await res.arrayBuffer());
        expect(pngSize(buf)).toEqual(CARD_SIZES[format]);
      }, 20_000);
    }
  }
});

describe("карточка: что показываем", () => {
  it("у топ-игрока все блоки, лучший скор с названием карты", () => {
    const stats = cardStats(mockTopPlayer, "en");
    expect(stats.map((s) => s.id)).toEqual([
      "plays",
      "hours",
      "topPlay",
      "rank",
      "mods",
      "medals",
      "archetype",
    ]);
    expect(stats.find((s) => s.id === "topPlay")?.sub).toContain("Hyperdrive");
  });

  it("у новичка только то, что есть, без нулей", () => {
    expect(cardStats(mockNewbie, "ru").map((s) => s.id)).toEqual(["plays"]);
  });
});

describe("картинки только с CDN osu!", () => {
  it("разрешены a.ppy.sh и assets.ppy.sh по https", () => {
    expect(isAllowedImageUrl("https://a.ppy.sh/123")).toBe(true);
    expect(isAllowedImageUrl("https://assets.ppy.sh/beatmaps/1/covers/cover@2x.jpg")).toBe(true);
    expect(isAllowedImageUrl("http://a.ppy.sh/123")).toBe(false);
    expect(isAllowedImageUrl("https://evil.example/a.png")).toBe(false);
    expect(isAllowedImageUrl("https://a.ppy.sh.evil.example/")).toBe(false);
    expect(isAllowedImageUrl("not a url")).toBe(false);
  });
});
