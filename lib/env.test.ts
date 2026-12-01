import { describe, expect, it } from "vitest";
import { missingEnv, requireEnv } from "./env";

describe("env", () => {
  it("перечисляет незаданные и пустые переменные", () => {
    expect(missingEnv(["osuClientId", "osuClientSecret"], { OSU_CLIENT_ID: "  " })).toEqual([
      "OSU_CLIENT_ID",
      "OSU_CLIENT_SECRET",
    ]);
  });

  it("возвращает значения и срезает слэш в конце APP_URL", () => {
    expect(
      requireEnv(["appUrl", "osuClientId"], { APP_URL: "https://x.dev/", OSU_CLIENT_ID: "42" }),
    ).toEqual({ appUrl: "https://x.dev", osuClientId: "42" });
  });

  it("падает с именами недостающих переменных", () => {
    expect(() => requireEnv(["databaseUrl"], {})).toThrow(/DATABASE_URL/);
  });
});
