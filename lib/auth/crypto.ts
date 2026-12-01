import {
  createCipheriv,
  createDecipheriv,
  createHmac,
  hkdfSync,
  randomBytes,
  timingSafeEqual,
} from "node:crypto";

/**
 * Шифрование токенов osu! (AES-256-GCM) и подпись cookie сессии (HMAC-SHA256).
 * Оба ключа выводятся из SESSION_SECRET через HKDF с разными info, сам секрет нигде не хранится.
 */
export interface SessionKeys {
  enc: Buffer;
  sign: Buffer;
}

export const MIN_SECRET_LENGTH = 32;

export function deriveKeys(secret: string): SessionKeys {
  if (secret.length < MIN_SECRET_LENGTH) {
    throw new Error(`SESSION_SECRET должен быть не короче ${MIN_SECRET_LENGTH} символов`);
  }
  const derive = (info: string) =>
    Buffer.from(hkdfSync("sha256", secret, "reverse-arrow", info, 32));
  return { enc: derive("token-encryption/v1"), sign: derive("cookie-signature/v1") };
}

const VERSION = "v1";

/** Шифрует строку: "v1.<iv>.<tag>.<ciphertext>" в base64url. */
export function encrypt(plain: string, key: Buffer): string {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", key, iv);
  const ct = Buffer.concat([cipher.update(plain, "utf8"), cipher.final()]);
  const tag = cipher.getAuthTag();
  return [VERSION, iv, tag, ct]
    .map((p) => (typeof p === "string" ? p : p.toString("base64url")))
    .join(".");
}

/** Расшифровывает результат encrypt. Бросает ошибку, если данные подменены или ключ другой. */
export function decrypt(sealed: string, key: Buffer): string {
  const [version, iv, tag, ct] = sealed.split(".");
  if (version !== VERSION || !iv || !tag || ct === undefined) throw new Error("bad ciphertext");
  const decipher = createDecipheriv("aes-256-gcm", key, Buffer.from(iv, "base64url"));
  decipher.setAuthTag(Buffer.from(tag, "base64url"));
  return Buffer.concat([decipher.update(Buffer.from(ct, "base64url")), decipher.final()]).toString(
    "utf8",
  );
}

function hmac(value: string, key: Buffer): string {
  return createHmac("sha256", key).update(value).digest("base64url");
}

/** Значение cookie: "<id>.<подпись>". */
export function signValue(value: string, key: Buffer): string {
  return `${value}.${hmac(value, key)}`;
}

/** Возвращает исходное значение, если подпись верна, иначе null. */
export function verifySigned(signed: string | undefined, key: Buffer): string | null {
  if (!signed) return null;
  const dot = signed.lastIndexOf(".");
  if (dot <= 0) return null;
  const value = signed.slice(0, dot);
  const given = Buffer.from(signed.slice(dot + 1));
  const expected = Buffer.from(hmac(value, key));
  if (given.length !== expected.length || !timingSafeEqual(given, expected)) return null;
  return value;
}

/** Случайный id сессии, 32 байта в base64url. */
export function newSessionId(): string {
  return randomBytes(32).toString("base64url");
}
