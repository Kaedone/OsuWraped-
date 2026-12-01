import { OSU_API_VERSION_HEADER } from "@/types";
import { OsuApiError } from "./errors";
import { osuLimiter, type Limiter } from "./limiter";

export const OSU_API_BASE = "https://osu.ppy.sh/api/v2";

export type Query = Record<string, string | number | boolean | (string | number)[] | undefined>;

export interface OsuClient {
  /** GET к osu! API v2 через ограничитель, с повторами на 429 и 5xx. path вида "/users/1/osu". */
  get<T>(path: string, query?: Query): Promise<T>;
}

export interface OsuClientOptions {
  /** Текущий access token (игрока или приложения). */
  getToken: () => Promise<string>;
  /**
   * Вызывается один раз на запрос при 401: обновить токен (refresh или новый токен приложения)
   * и вернуть его. null, если обновить нельзя, тогда наружу уйдёт OsuApiError(401).
   */
  onUnauthorized?: () => Promise<string | null>;
  fetchImpl?: typeof fetch;
  limiter?: Limiter;
  /** Сколько раз повторять 429, 5xx и сетевые ошибки. */
  maxRetries?: number;
  /** Дольше этого Retry-After не ждём, а сразу отдаём ошибку «osu! недоступен». */
  maxRetryAfterMs?: number;
  sleep?: (ms: number) => Promise<void>;
}

export function buildUrl(path: string, query: Query = {}): string {
  const url = new URL(OSU_API_BASE + path);
  for (const [key, value] of Object.entries(query)) {
    if (value === undefined) continue;
    if (Array.isArray(value)) {
      for (const v of value) url.searchParams.append(`${key}[]`, String(v));
    } else {
      url.searchParams.set(key, String(value));
    }
  }
  return url.toString();
}

/** Retry-After в мс: секунды или HTTP-дата. По умолчанию 2 с. */
export function parseRetryAfter(header: string | null, now = Date.now()): number {
  if (!header) return 2000;
  const seconds = Number(header);
  if (Number.isFinite(seconds)) return Math.max(0, seconds * 1000);
  const date = Date.parse(header);
  return Number.isNaN(date) ? 2000 : Math.max(0, date - now);
}

export function createOsuClient(opts: OsuClientOptions): OsuClient {
  const fetchImpl = opts.fetchImpl ?? fetch;
  const limiter = opts.limiter ?? osuLimiter;
  const maxRetries = opts.maxRetries ?? 3;
  const maxRetryAfterMs = opts.maxRetryAfterMs ?? 30_000;
  const sleep = opts.sleep ?? ((ms) => new Promise<void>((r) => setTimeout(r, ms)));

  async function get<T>(path: string, query?: Query): Promise<T> {
    const url = buildUrl(path, query);
    let token = await opts.getToken();
    let refreshed = false;

    for (let attempt = 0; ; attempt++) {
      let res: Response;
      try {
        res = await limiter.schedule(() =>
          fetchImpl(url, {
            headers: {
              Accept: "application/json",
              Authorization: `Bearer ${token}`,
              ...OSU_API_VERSION_HEADER,
            },
            cache: "no-store",
          }),
        );
      } catch (err) {
        if (attempt < maxRetries) {
          await sleep(1000 * 2 ** attempt);
          continue;
        }
        throw new OsuApiError(0, path, `osu! API ${path}: ${(err as Error).message}`);
      }

      if (res.ok) return (await res.json()) as T;

      if (res.status === 401 && !refreshed && opts.onUnauthorized) {
        refreshed = true;
        const next = await opts.onUnauthorized();
        if (next) {
          token = next;
          attempt--; // обновление токена не считается повтором
          continue;
        }
      }

      if (res.status === 429 && attempt < maxRetries) {
        const wait = parseRetryAfter(res.headers.get("retry-after"));
        if (wait <= maxRetryAfterMs) {
          limiter.pauseFor(wait);
          continue;
        }
      }

      if (res.status >= 500 && attempt < maxRetries) {
        await sleep(1000 * 2 ** attempt);
        continue;
      }

      throw new OsuApiError(res.status, path);
    }
  }

  return { get };
}
