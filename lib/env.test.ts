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

describe("legalEnv", () => {
  it("читает данные оператора, пустые значения превращает в null", async () => {
    const { legalEnv, missingLegalEnv } = await import("./env");
    const source = { LEGAL_OPERATOR_NAME: " Иван ", LEGAL_CONTACT_EMAIL: "" };
    expect(legalEnv(source)).toEqual({
      operatorName: "Иван",
      contactEmail: null,
      dbLocation: null,
    });
    expect(missingLegalEnv(source)).toEqual(["LEGAL_CONTACT_EMAIL", "LEGAL_DB_LOCATION"]);
  });
});
