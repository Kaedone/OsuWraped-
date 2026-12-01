/**
 * Картинки для карточки (аватар, обложка) заранее скачиваем сами и отдаём в Satori
 * как data: URL. Так битая или медленная картинка не роняет всю карточку: её просто нет.
 */

/** Откуда разрешено брать картинки: только CDN osu!. */
const ALLOWED_HOSTS = new Set(["a.ppy.sh", "assets.ppy.sh"]);
const ALLOWED_TYPES = new Set(["image/png", "image/jpeg", "image/gif"]);
const MAX_BYTES = 4 * 1024 * 1024;
const TIMEOUT_MS = 3000;

export type ImageFetcher = (url: string) => Promise<string | null>;

export function isAllowedImageUrl(url: string): boolean {
  try {
    const u = new URL(url);
    return u.protocol === "https:" && ALLOWED_HOSTS.has(u.hostname);
  } catch {
    return false;
  }
}

/** data: URL картинки или null (чужой хост, ошибка, таймаут, неподходящий формат). */
export const fetchImageAsDataUrl: ImageFetcher = async (url) => {
  if (!isAllowedImageUrl(url)) return null;
  try {
    const res = await fetch(url, { signal: AbortSignal.timeout(TIMEOUT_MS) });
    if (!res.ok) return null;
    const type = (res.headers.get("content-type") ?? "").split(";")[0].trim().toLowerCase();
    if (!ALLOWED_TYPES.has(type)) return null;
    const buf = Buffer.from(await res.arrayBuffer());
    if (buf.byteLength === 0 || buf.byteLength > MAX_BYTES) return null;
    return `data:${type};base64,${buf.toString("base64")}`;
  } catch {
    return null;
  }
};
