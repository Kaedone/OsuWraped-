# osu! Wrapped 2026

Сайт в духе Spotify Wrapped для osu!: игрок входит через свой osu!-профиль и получает
анимированную историю «твой 2026 год в osu!» и картинку для шеринга.

План проекта: https://claude.ai/artifact/Q6uqNfMwdkYd8NQwDo2FkL

## Стек

Next.js (App Router) + TypeScript, Tailwind CSS, Vitest, ESLint + Prettier.
Хостинг Vercel, база Postgres на Neon. CI: GitHub Actions (`.github/workflows/ci.yml`).

## Запуск локально

```bash
npm ci
cp .env.example .env.local   # заполнить значения
npm run dev                  # http://localhost:3000
```

Проверки (то же самое гоняет CI):

```bash
npm run check   # lint + typecheck + prettier + тесты
npm run build
```

`GET /api/health` показывает, каких переменных окружения не хватает (без значений).

## Структура и владельцы папок

| Папка                                                 | Что лежит                                                  | Задача |
| ----------------------------------------------------- | ---------------------------------------------------------- | ------ |
| `types/`, `mocks/`, `data/`                           | контракты (`WrappedData`, типы API), моки, каталог медалей | T2     |
| `lib/osu/`                                            | клиент osu! API, ограничитель, повторы                     | T3     |
| `lib/stats/`                                          | расчёты итогов, архетипы                                   | T4     |
| `lib/db/`, `app/api/cron/`                            | схема БД, кэш, снимки, cron                                | T5     |
| `components/slides/`                                  | плеер сторис и слайды                                      | T6     |
| `app/api/card/`                                       | картинки для шеринга (next/og)                             | T7     |
| `lib/auth/`, `app/api/auth/`, `app/page.tsx`, `i18n/` | вход через osu!, главная, тексты                           | T8     |
| `lib/env.ts`, CI, конфиги                             | каркас                                                     | T1     |

Режим игры (`osu`, `taiko`, `fruits`, `mania`) везде передаётся параметром: в MVP только
osu!standard, но остальные режимы должны подключаться конфигом, без переделки слайдов.

## Вход через osu!

`/api/auth/login` отправляет на osu.ppy.sh с `state` в cookie. `/api/auth/callback` проверяет `state`,
меняет code на токены, узнаёт id игрока и создаёт сессию: токены зашифрованы AES-256-GCM в таблице
`sessions`, в cookie `ra_session` только подписанный id (httpOnly, 30 дней). Ключи выводятся из
`SESSION_SECRET`. Access token обновляется через refresh сам (`lib/auth/session.ts`).

- `POST /api/auth/logout`: выход (токен отзывается на osu!).
- `POST /api/auth/delete`: «удалить мои данные», стирает всё про игрока и ведёт на `/?deleted=1`.
- `GET /api/auth/me`: `{ signedIn, userId, username }`.
- После входа игрок попадает на `/year`, ошибки входа ведут на `/?auth=cancelled|expired|unavailable|invalid`.

## Итоги игрока

`/year` и `GET /api/year?ruleset=osu` собирают итог вошедшего игрока (`lib/wrapped`):
кэш `wrapped_cache` → osu! API (5–6 запросов) → `lib/stats` → сравнения из `visitor_metrics` →
кэш. Заодно игрок попадает в `tracked_users`, и пишется первый снимок статистики из `/me`.
Без входа `/year` ведёт на `/?auth=expired`, API отвечает 401.

В серверном коде: `getCurrentUser()` (id и ник для UI), `getCurrentSession()` и
`getCurrentUserClient()` из `@/lib/auth/server`.

## Снимки статистики

Раз в сутки Vercel сам вызывает `/api/cron/snapshots` (`vercel.json`). За один вызов
успевает около 25 игроков (половина лимита API, 60 секунд на функцию), поэтому
GitHub Actions (`.github/workflows/snapshots-cron.yml`) вызывает тот же адрес каждый час.
Первыми обходятся игроки без снимков, потом те, у кого последний снимок самый старый.

Чтобы ежечасный запуск заработал, добавь два секрета в репозиторий:

1. Открой GitHub → репозиторий → Settings → Secrets and variables → Actions → New repository secret.
2. `APP_URL`: адрес сайта, `https://reverse-arrow.fyi` (тот же, что `APP_URL` в Vercel).
3. `CRON_SECRET`: точно то же значение, что в переменных окружения Vercel.
4. Проверить: вкладка Actions → Snapshots cron → Run workflow. В логе будет JSON с числом снимков.

Пока секретов нет, workflow ничего не делает и не падает.

## Мониторинг

Необработанные ошибки сервера пишутся в таблицу `error_log` (Neon) через `instrumentation.ts` и,
если заданы `TELEGRAM_BOT_TOKEN` и `TELEGRAM_CHAT_ID`, приходят алертом в Telegram: одинаковую ошибку
не чаще раза в 15 минут, всего не больше 10 алертов в час. В журнал и алерт попадает только путь без
параметров, тип и обезличенный текст (без id игроков, IP, cookie, токенов); записи старше 30 дней
удаляет ночной cron. `/api/health` проверяет окружение и базу (`SELECT 1`) и отвечает 503 при сбое:
на него ставится внешний пинг (UptimeRobot, раз в 5 минут). Код: `lib/monitoring`.
