import { telegramEnv } from "@/lib/env";

/**
 * Отправка алерта в Telegram. Без токена или чата ничего не делает. Не бросает и не ждёт
 * дольше 5 секунд: алерт не должен тормозить ответ пользователю.
 */
export async function sendTelegram(
  text: string,
  opts: { source?: Parameters<typeof telegramEnv>[0]; fetchImpl?: typeof fetch } = {},
): Promise<void> {
  const { botToken, chatId } = telegramEnv(opts.source);
  if (!botToken || !chatId) return;
  const doFetch = opts.fetchImpl ?? fetch;
  try {
    const res = await doFetch(`https://api.telegram.org/bot${botToken}/sendMessage`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ chat_id: chatId, text, disable_web_page_preview: true }),
      signal: AbortSignal.timeout(5000),
    });
    if (!res.ok) console.error("[monitoring] telegram responded", res.status);
  } catch {
    // Токен в тексте ошибки не светим.
    console.error("[monitoring] telegram request failed");
  }
}
