import { unstable_rethrow } from "next/navigation";
import { getCurrentUser } from "@/lib/auth/server";

export type CurrentUser = { userId: number; username: string | null };

/**
 * Вошедший игрок для главной. Если сессии не настроены (нет переменных окружения или базы),
 * главная всё равно открывается: показываем кнопку входа, а ошибку пишем в лог.
 */
export async function currentUserOrNull(): Promise<CurrentUser | null> {
  try {
    return await getCurrentUser();
  } catch (err) {
    unstable_rethrow(err); // внутренние ошибки Next (пререндер, редиректы) не глотаем
    console.error("[home] getCurrentUser", err);
    return null;
  }
}
