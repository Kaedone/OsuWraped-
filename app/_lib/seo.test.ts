import { describe, expect, it } from "vitest";
import { languageAlternates, localizedUrl, siteUrl } from "./seo";

describe("seo", () => {
  it("берёт адрес из APP_URL и срезает слэш, иначе продовый адрес Vercel", () => {
    expect(siteUrl({ APP_URL: "https://ra.dev/" })).toBe("https://ra.dev");
    expect(siteUrl({ VERCEL_PROJECT_PRODUCTION_URL: "ra.vercel.app" })).toBe(
      "https://ra.vercel.app",
    );
    expect(siteUrl({})).toBe("http://localhost:3000");
  });

  it("английская версия без параметра, русская с ?lang=ru", () => {
    expect(localizedUrl("/", "en", "https://ra.dev")).toBe("https://ra.dev/");
    expect(localizedUrl("/", "ru", "https://ra.dev")).toBe("https://ra.dev/?lang=ru");
    expect(localizedUrl("/terms", "ru", "https://ra.dev")).toBe("https://ra.dev/terms?lang=ru");
  });

  it("hreflang: все языки и x-default на английскую версию", () => {
    expect(languageAlternates("/privacy", "https://ra.dev")).toEqual({
      en: "https://ra.dev/privacy",
      ru: "https://ra.dev/privacy?lang=ru",
      "x-default": "https://ra.dev/privacy",
    });
  });
});
