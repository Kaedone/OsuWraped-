import { describe, expect, it } from "vitest";
import { isSameOrigin } from "./origin";

const APP = "https://reverse-arrow.vercel.app";
const post = (headers: Record<string, string>) =>
  new Request(`${APP}/api/share`, { method: "POST", headers });

describe("isSameOrigin", () => {
  it("свой Origin: пускает", () => {
    expect(isSameOrigin(post({ origin: APP }), APP)).toBe(true);
  });

  it("чужой Origin: не пускает, даже если Referer свой", () => {
    expect(isSameOrigin(post({ origin: "https://evil.test", referer: `${APP}/year` }), APP)).toBe(
      false,
    );
  });

  it("Origin null (sandbox, data:): не пускает", () => {
    expect(isSameOrigin(post({ origin: "null" }), APP)).toBe(false);
  });

  it("поддомен и другой порт не считаются своими", () => {
    expect(isSameOrigin(post({ origin: "https://x.reverse-arrow.vercel.app" }), APP)).toBe(false);
    expect(isSameOrigin(post({ origin: `${APP}:8443` }), APP)).toBe(false);
  });

  it("без Origin: решает Sec-Fetch-Site", () => {
    expect(isSameOrigin(post({ "sec-fetch-site": "same-origin" }), APP)).toBe(true);
    expect(isSameOrigin(post({ "sec-fetch-site": "cross-site" }), APP)).toBe(false);
    expect(isSameOrigin(post({ "sec-fetch-site": "same-site" }), APP)).toBe(false);
  });

  it("без Origin и Sec-Fetch-Site: решает Referer", () => {
    expect(isSameOrigin(post({ referer: `${APP}/year?lang=en` }), APP)).toBe(true);
    expect(isSameOrigin(post({ referer: "https://evil.test/page" }), APP)).toBe(false);
    expect(isSameOrigin(post({ referer: "not a url" }), APP)).toBe(false);
  });

  it("без всех сигналов: не пускает", () => {
    expect(isSameOrigin(post({}), APP)).toBe(false);
  });
});
