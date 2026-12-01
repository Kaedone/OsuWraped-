/**
 * Коды ошибок входа, которые главная показывает по `/?auth=<код>`.
 * Серверная часть входа (app/api/auth) редиректит на главную с одним из них:
 * - cancelled: игрок нажал «Отмена» на osu.ppy.sh (`error` в callback);
 * - expired: сессия или refresh-токен истекли, нужно войти заново;
 * - unavailable: osu! API не ответил или вернул 5xx/429;
 * - invalid: не сошёлся state или нет code.
 */
export const AUTH_ERRORS = ["cancelled", "expired", "unavailable", "invalid"] as const;
export type AuthError = (typeof AUTH_ERRORS)[number];

/** Старые коды заглушки входа из каркаса. */
const ALIASES: Record<string, AuthError> = { error: "unavailable" };

export function parseAuthError(value: string | string[] | undefined): AuthError | null {
  const raw = Array.isArray(value) ? value[0] : value;
  if (!raw) return null;
  if ((AUTH_ERRORS as readonly string[]).includes(raw)) return raw as AuthError;
  return ALIASES[raw] ?? null;
}
