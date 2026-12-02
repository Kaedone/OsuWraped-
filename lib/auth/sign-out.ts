import { deleteAllUserData } from "@/lib/db/erase";
import { decrypt } from "./crypto";
import { revokeToken } from "./osu-oauth";
import { endSession, type AuthDeps, type Session } from "./session";

/**
 * Выход: удаляем сессию, потом отзываем токен на osu!.
 * eraseData: «удалить мои данные», вместо одной сессии стираем всё про игрока одной транзакцией
 * (кэш, снимки, метрики, публикации, все сессии на всех устройствах).
 *
 * Сбой базы бросается наружу: роут сообщит игроку, что ничего не удалилось. Отзыв токена
 * идёт после стирания и только по возможности: недоступный osu! не мешает удалить данные.
 */
export async function signOut(
  deps: AuthDeps,
  session: Session,
  opts: { eraseData?: boolean } = {},
): Promise<void> {
  // Токен расшифровываем заранее: после стирания сессии его уже не достать.
  let token: string | null = null;
  try {
    token = decrypt(session.record.accessTokenEnc, deps.keys.enc);
  } catch {
    token = null;
  }

  if (opts.eraseData) {
    await deleteAllUserData(deps.db, session.userId);
  } else {
    await endSession(deps, session);
  }

  if (token) await revokeToken(token, deps.fetchImpl);
}
