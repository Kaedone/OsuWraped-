# mocks/fixtures

Живые ответы osu! API v2 (osu!standard), сняты токеном приложения 2026-12-01
скриптом `scripts/fetch-fixtures.mjs`. Профили обезличены: ник → `fixture_<метка>`, id игрока →
`9100001`…`9100005` (и в ссылках `/users/{id}`), аватары, обложка и команда → заглушки, личные поля
(page, discord, twitter, previous_usernames, …) обнулены. Скоры, карты, мапсеты и мапперы как есть.

| Метка      | Кто                                     |
| ---------- | --------------------------------------- |
| `top100`   | ранг ~43                                |
| `rank10k`  | ранг ~10 000                            |
| `rank200k` | ранг ~210 000                           |
| `newbie`   | зарегистрирован в июне 2026, ~1 900 игр |
| `mania`    | ~27 000 игр в mania и ~2 400 в standard |

Файлы в каждой папке: `me.json` (это `GET /users/{id}/osu` плюс `statistics_rulesets` из
`GET /users?ids[]=`, то есть то же, что вернёт `GET /me/osu`), `scores-best-0.json`,
`scores-best-100.json`, `most-played.json`, `scores-firsts.json`, `recent-activity.json`, `meta.json`.

В коде: `loadFixture("rank10k")` из `@/mocks/fixtures` (только тесты и сервер).
Переснять: `OSU_CLIENT_ID=… OSU_CLIENT_SECRET=… node scripts/fetch-fixtures.mjs`.
