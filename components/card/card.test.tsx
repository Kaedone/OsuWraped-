import { describe, expect, it } from "vitest";
import { allMocks, mockNewbie, mockTopPlayer } from "@/mocks/wrapped";
import { isAllowedImageUrl } from "./images";
import { renderCard } from "./render";
import { summaryStats as cardStats } from "@/components/slides/summary-stats";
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
  it("у топ-игрока все блоки, ранг как топ-N%, тип игрока во всю ширину", () => {
    const stats = cardStats(mockTopPlayer, "en");
    expect(stats.map((s) => s.id)).toEqual([
      "plays",
      "hours",
      "topPlay",
      "rank",
      "mods",
      "medals",
      "mapOfYear",
      "mapperOfYear",
      "archetype",
    ]);
    expect(stats.find((s) => s.id === "rank")?.value).toBe("top-0.06%");
    expect(stats.find((s) => s.id === "archetype")?.wide).toBe(true);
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

describe("карточка: ник как текст, не разметка (У12)", () => {
  const evil = `<img src=x onerror=alert(1)>"'&`;
  const data = { ...mockTopPlayer, user: { ...mockTopPlayer.user, username: evil } };

  it("в разметке ник экранирован", async () => {
    const { renderToStaticMarkup } = await import("react-dom/server");
    const { ShareCard } = await import("./ShareCard");
    const html = renderToStaticMarkup(
      <ShareCard data={data} locale="en" format="og" avatar={null} site="example.test" />,
    );
    expect(html).not.toContain("<img src=x");
    expect(html).toContain("&lt;img src=x onerror=alert(1)&gt;");
  });

  it("PNG собирается без ошибок", async () => {
    const res = await renderCard({
      data,
      locale: "en",
      format: "og",
      site: "example.test",
      fetchImage: noImages,
    });
    expect(pngSize(Buffer.from(await res.arrayBuffer()))).toEqual(CARD_SIZES.og);
  }, 20_000);
});
