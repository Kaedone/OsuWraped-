# lib/osu

Клиент osu! API v2 (T3). Только сервер.

- `createOsuClient({ getToken, onUnauthorized })`: GET с заголовком `x-api-version`, общий ограничитель
  1 запрос/с на процесс (`osuLimiter`), повторы на 429 (по `Retry-After`, не дольше 30 с), на 5xx и
  сетевые ошибки (до 3 раз), один refresh токена на 401. Ошибки: `OsuApiError` (`isUnauthorized`,
  `isNotFound`, `isUnavailable`).
- `appClient()`: клиент с токеном приложения (client credentials, кэшируется до истечения).
- Эндпоинты (режим всегда параметр): `getMe`, `getUser`, `getUserStatistics` (404 → null, для cron),
  `getBestScores` (до 200), `getMostPlayed`, `getFirsts`, `getRecentActivity`, `getUsers` (пачками по 50),
  `fetchWrappedRaw` (всё для одного итога токеном игрока).

Клиент от имени вошедшего игрока: `getCurrentUserClient()` из `@/lib/auth/server`.
