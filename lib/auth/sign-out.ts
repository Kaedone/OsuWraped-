import { deleteAllUserData } from "@/lib/db/erase";
import { revokeToken } from "./osu-oauth";
import { accessToken, endSession, type AuthDeps, type Session } from "./session";

/**
 * Выход: отзываем токен на osu! (если получится) и удаляем сессию.
 * eraseData: «удалить мои данные», вдобавок стираем всё про игрока (кэш, снимки, метрики,
 * публикации, все сессии на всех устройствах).
 */
export async function signOut(
  deps: AuthDeps,
  session: Session,
  opts: { eraseData?: boolean } = {},
): Promise<void> {
  try {
    await revokeToken(await accessToken(deps, session), deps.fetchImpl);
  } catch {
    // токен уже не работает или osu! недоступен: выходим всё равно
  }
  if (opts.eraseData) {
    await deleteAllUserData(deps.db, session.userId);
  } else {
    await endSession(deps, session);
  }
}
