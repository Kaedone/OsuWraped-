<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

## Правила проекта osu! Wrapped

- Общение и тексты для пользователя на русском. Код, имена и коммиты можно на английском.
- Каждый агент трогает только папки своей задачи (таблица в README.md). Контракты в `types/`
  меняются только через координатора.
- Секреты только в переменных окружения. Новую переменную добавляй в `.env.example` и `lib/env.ts`.
- Браузер никогда не ходит в osu! API напрямую: все запросы и токены только на сервере.
- Режим игры всегда параметр, не хардкод `osu`.
- Перед PR: `npm run check` и `npm run build` зелёные.
