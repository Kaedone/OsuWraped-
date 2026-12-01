import { describe, expect, it } from "vitest";
import { decrypt, deriveKeys, encrypt, newSessionId, signValue, verifySigned } from "./crypto";

const keys = deriveKeys("x".repeat(40));

describe("шифрование токенов", () => {
  it("расшифровывает своё и не раскрывает текст", () => {
    const sealed = encrypt("secret-token", keys.enc);
    expect(sealed).not.toContain("secret-token");
    expect(decrypt(sealed, keys.enc)).toBe("secret-token");
    expect(encrypt("secret-token", keys.enc)).not.toBe(sealed); // случайный iv
  });

  it("падает на подмене и чужом ключе", () => {
    const sealed = encrypt("t", keys.enc);
    const parts = sealed.split(".");
    // Портим каждый байт шифротекста (XOR 0xff), чтобы подмена гарантированно отличалась.
    parts[3] = Buffer.from(Buffer.from(parts[3], "base64url").map((b) => b ^ 0xff)).toString(
      "base64url",
    );
    expect(() => decrypt(parts.join("."), keys.enc)).toThrow();
    expect(() => decrypt(sealed, deriveKeys("y".repeat(40)).enc)).toThrow();
  });

  it("требует длинный SESSION_SECRET", () => {
    expect(() => deriveKeys("short")).toThrow(/SESSION_SECRET/);
  });

  it("ключи шифрования и подписи разные", () => {
    expect(keys.enc.equals(keys.sign)).toBe(false);
  });
});

describe("подпись cookie", () => {
  it("проверяет подпись", () => {
    const id = newSessionId();
    const signed = signValue(id, keys.sign);
    expect(verifySigned(signed, keys.sign)).toBe(id);
    expect(verifySigned(signed.slice(0, -1) + "A", keys.sign)).toBeNull();
    expect(verifySigned(`${newSessionId()}.${signed.split(".")[1]}`, keys.sign)).toBeNull();
    expect(verifySigned(undefined, keys.sign)).toBeNull();
    expect(verifySigned("nodot", keys.sign)).toBeNull();
  });
});
