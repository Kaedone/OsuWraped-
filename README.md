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

## Вход через osu! (заглушка)

`/api/auth/login` отправляет на osu.ppy.sh с `state` в cookie, `/api/auth/callback` проверяет
`state`, меняет code на токен и запрашивает `GET /me`, чтобы убедиться, что ключи верные.
Токены пока нигде не хранятся: сессии, шифрование и выход делает T8.
