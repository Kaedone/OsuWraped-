import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { SLIDE_IDS } from "@/types";
import { RA_HEX, RA_TOKENS, SLIDE_COLORS } from "./palette";

describe("палитра слайдов", () => {
  it("hex совпадают с --ra-* в app/globals.css", () => {
    const css = readFileSync(join(process.cwd(), "app/globals.css"), "utf8");
    for (const t of RA_TOKENS) {
      const m = css.match(new RegExp(`--ra-${t}:\\s*(#[0-9a-fA-F]{6})`));
      expect(m?.[1]?.toLowerCase(), t).toBe(RA_HEX[t]);
    }
  });

  it("у каждого слайда есть цвета, оранжевым фон не заливаем, соседи разные", () => {
    for (const id of SLIDE_IDS) expect(SLIDE_COLORS[id].bg).not.toBe("orange");
    for (let i = 1; i < SLIDE_IDS.length - 1; i++)
      expect(SLIDE_COLORS[SLIDE_IDS[i]].bg, SLIDE_IDS[i]).not.toBe(
        SLIDE_COLORS[SLIDE_IDS[i - 1]].bg,
      );
  });
});
