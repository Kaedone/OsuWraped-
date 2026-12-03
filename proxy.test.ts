import { describe, expect, it } from "vitest";
import { canonicalRedirect } from "./proxy";

const PROD = { VERCEL_ENV: "production", APP_URL: "https://reverse-arrow.fyi/" };
const url = (path: string) => new URL(`https://reverse-arrow.vercel.app${path}`);

describe("canonicalRedirect", () => {
  it("ведёт со старого адреса на свой домен с путём и параметрами", () => {
    expect(canonicalRedirect(url("/terms?lang=ru"), "reverse-arrow.vercel.app", PROD)).toBe(
      "https://reverse-arrow.fyi/terms?lang=ru",
    );
    expect(canonicalRedirect(url("/"), "Reverse-Arrow.vercel.app", PROD)).toBe(
      "https://reverse-arrow.fyi/",
    );
  });

  it("не трогает API, свой домен, превью и случай без своего домена", () => {
    expect(canonicalRedirect(url("/api/health"), "reverse-arrow.vercel.app", PROD)).toBeNull();
    expect(canonicalRedirect(url("/"), "reverse-arrow.fyi", PROD)).toBeNull();
    expect(
      canonicalRedirect(url("/"), "x-git-branch.vercel.app", { ...PROD, VERCEL_ENV: "preview" }),
    ).toBeNull();
    expect(
      canonicalRedirect(url("/"), "reverse-arrow.vercel.app", {
        VERCEL_ENV: "production",
        APP_URL: "https://reverse-arrow.vercel.app",
      }),
    ).toBeNull();
    expect(
      canonicalRedirect(url("/"), "reverse-arrow.vercel.app", { VERCEL_ENV: "production" }),
    ).toBeNull();
  });
});
