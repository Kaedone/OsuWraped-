/**
 * Ограничитель «не чаще одного запроса в N мс» на процесс сервера.
 * ppy просит держаться ~60 запросов в минуту, поэтому по умолчанию 1 запрос в секунду.
 * На Vercel у каждого экземпляра функции свой ограничитель: общий лимит держит кэш (T5),
 * а 429 от osu! обрабатывает клиент повтором.
 */
export interface Limiter {
  /** Выполняет fn, когда подойдёт очередь. Очередь строго по порядку вызова. */
  schedule<T>(fn: () => Promise<T>): Promise<T>;
  /** Сдвинуть следующий слот, например после 429 с Retry-After. */
  pauseFor(ms: number): void;
}

export function createLimiter(
  opts: {
    intervalMs?: number;
    now?: () => number;
    sleep?: (ms: number) => Promise<void>;
  } = {},
): Limiter {
  const intervalMs = opts.intervalMs ?? 1000;
  const now = opts.now ?? Date.now;
  const sleep = opts.sleep ?? ((ms) => new Promise<void>((r) => setTimeout(r, ms)));
  let nextAt = 0;
  let tail: Promise<unknown> = Promise.resolve();

  return {
    schedule<T>(fn: () => Promise<T>): Promise<T> {
      const run = async () => {
        const wait = nextAt - now();
        if (wait > 0) await sleep(wait);
        nextAt = now() + intervalMs;
        return fn();
      };
      const result = tail.then(run, run);
      // Ошибка одного запроса не должна ломать очередь.
      tail = result.catch(() => undefined);
      return result;
    },
    pauseFor(ms: number) {
      nextAt = Math.max(nextAt, now() + ms);
    },
  };
}

/** Общий ограничитель процесса для всех запросов к osu! API. */
export const osuLimiter: Limiter = createLimiter();
