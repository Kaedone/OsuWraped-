import { describe, expect, it } from "vitest";
import { parseAuthError } from "./auth-notice";

describe("parseAuthError", () => {
  it("принимает известные коды", () => {
    expect(parseAuthError("cancelled")).toBe("cancelled");
    expect(parseAuthError("expired")).toBe("expired");
    expect(parseAuthError(["invalid", "expired"])).toBe("invalid");
  });

  it("переводит старый код заглушки error в unavailable", () => {
    expect(parseAuthError("error")).toBe("unavailable");
  });

  it("игнорирует пустое и неизвестное", () => {
    expect(parseAuthError(undefined)).toBeNull();
    expect(parseAuthError("ok")).toBeNull();
    expect(parseAuthError("<script>")).toBeNull();
  });
});
