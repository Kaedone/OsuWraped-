import { createHash } from "node:crypto";
import type { Db } from "@/lib/db/client";

/**
 * Журнал ошибок сервера и алерты (план мониторинга, вариант А).
 * В журнал и в алерт попадает только техническая информация: путь без параметров, тип,
 * обезличенный текст и отпечаток. Id игроков, IP, cookie, токены и параметры адреса не сохраняем.
 */

/** Одну и ту же ошибку в Telegram шлём не чаще, чем раз в это время. */
export const ALERT_COOLDOWN_MS = 15 * 60 * 1000;
/** Всего алертов за час не больше, чтобы чат не завалило. */
export const ALERTS_PER_HOUR = 10;
/** Сколько дней хранится журнал. */
export const ERROR_LOG_RETENTION_DAYS = 30;

const MAX_MESSAGE = 200;

/** Путь без параметров; числа и токены ссылок заменены на заглушки (/s/:token, /:id). */
export function scrubPath(raw: string): string {
  const path = raw.split(/[?#]/)[0] || "/";
  return path
    .replace(/^\/s\/[^/]+/, "/s/:token")
    .split("/")
    .map((seg) => (/^\d+$/.test(seg) ? ":id" : seg))
    .join("/")
    .slice(0, 120);
}

const HEX = "[0-9a-f]{1,4}";
const OCTET = "(?:25[0-5]|2[0-4]\\d|1\\d\\d|[1-9]?\\d)";
const IPV4 = `${OCTET}(?:\\.${OCTET}){3}`;
/**
 * IPv6: полная форма из 8 групп или сжатая с «::» (в т. ч. ::1 и ::ffff:1.2.3.4).
 * Вокруг адреса не должно быть букв и цифр, чтобы не задевать «Foo::bar» и время «12:30:45».
 */
const IPV6_RE = new RegExp(
  `(?<![\\w:])(?:(?:${HEX}:){7}${HEX}|(?=[0-9a-f:]*[0-9a-f])(?:${HEX}(?::${HEX})*)?::(?:${HEX}(?::${HEX})*)?(?::${IPV4})?)(?!\\w|:[0-9a-f]|\\.\\d)`,
  "gi",
);
/** IPv4 вместе с портом, если он есть. */
const IPV4_RE = new RegExp(`(?<![\\w.])${IPV4}(?::\\d{1,5})?(?!\\w|\\.\\d)`, "g");

/** Первая строка сообщения без чисел-идентификаторов, IP, почт, ссылок и длинных токенов. */
export function scrubMessage(raw: string): string {
  return (raw.split("\n")[0] ?? "")
    .replace(/https?:\/\/\S+/g, "<url>")
    .replace(/[\w.+-]+@[\w-]+\.[\w.-]+/g, "<email>")
    .replace(IPV6_RE, "<ip>")
    .replace(IPV4_RE, "<ip>")
    .replace(/\b[A-Za-z0-9_-]{24,}\b/g, "<token>")
    .replace(/\d{4,}/g, "#")
    .slice(0, MAX_MESSAGE);
}

export function fingerprint(kind: string, path: string, message: string): string {
  return createHash("sha1").update(`${kind}|${path}|${message}`).digest("hex").slice(0, 16);
}

export interface ErrorReport {
  /** Откуда: render, route, action, proxy, cron, health… */
  kind: string;
  /** Путь запроса (параметры будут отброшены). */
  path: string;
  error: unknown;
}

export interface RecordDeps {
  db: Db;
  /** Отправка алерта. Не должна бросать. */
  notify?: (text: string) => Promise<void>;
  now?: Date;
}

/**
 * Пишет ошибку в журнал и при необходимости шлёт алерт. Никогда не бросает:
 * мониторинг не должен ломать обработку запроса. Возвращает true, если алерт отправлен.
 */
export async function recordError(deps: RecordDeps, report: ErrorReport): Promise<boolean> {
  try {
    const now = deps.now ?? new Date();
    const path = scrubPath(report.path);
    const message = scrubMessage(
      report.error instanceof Error ? report.error.message : String(report.error),
    );
    const fp = fingerprint(report.kind, path, message);
    const nowIso = now.toISOString();

    const rows = await deps.db.query<{ count: number; alerted_at: string | null }>(
      `INSERT INTO error_log (fingerprint, kind, path, message, first_seen, last_seen)
       VALUES ($1, $2, $3, $4, $5, $5)
       ON CONFLICT (fingerprint)
       DO UPDATE SET count = error_log.count + 1, last_seen = EXCLUDED.last_seen
       RETURNING count, alerted_at`,
      [fp, report.kind, path, message, nowIso],
    );
    const row = rows[0];
    if (!deps.notify || !row) return false;

    const alertedAt = row.alerted_at ? new Date(row.alerted_at).getTime() : 0;
    if (now.getTime() - alertedAt < ALERT_COOLDOWN_MS) return false;

    const hourAgo = new Date(now.getTime() - 60 * 60 * 1000).toISOString();
    const recent = await deps.db.query<{ n: number | string }>(
      `SELECT count(*) AS n FROM error_log WHERE alerted_at > $1`,
      [hourAgo],
    );
    if (Number(recent[0]?.n ?? 0) >= ALERTS_PER_HOUR) return false;

    await deps.db.query(`UPDATE error_log SET alerted_at = $2 WHERE fingerprint = $1`, [
      fp,
      nowIso,
    ]);
    await deps.notify(
      `Reverse Arrow: ошибка (${report.kind})\n${path}\n${message}\nВсего таких: ${row.count}\nЛоги: https://vercel.com/kaedone/reverse-arrow/logs`,
    );
    return true;
  } catch (err) {
    console.error("[monitoring] recordError failed", err);
    return false;
  }
}

/** Удаляет записи старше срока хранения. Возвращает число удалённых. */
export async function purgeOldErrors(db: Db, now: Date = new Date()): Promise<number> {
  const cutoff = new Date(now.getTime() - ERROR_LOG_RETENTION_DAYS * 24 * 60 * 60 * 1000);
  const rows = await db.query(`DELETE FROM error_log WHERE last_seen < $1 RETURNING fingerprint`, [
    cutoff.toISOString(),
  ]);
  return rows.length;
}
