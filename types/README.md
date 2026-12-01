# types

Контракты (задача T2, меняются только через тимлида):

- `osu-api.ts`: сырые ответы osu! API v2, только нужные поля. Запросы шлём с `OSU_API_VERSION_HEADER`.
- `wrapped.ts`: `WrappedData`, всё для слайдов, плеера и картинок. Порядок слайдов: `SLIDE_IDS`.
- `wrapped.test.ts`: инварианты контракта (`contractProblems`). Расчёты T4 гоняют их на своих результатах.

Импорт: `import type { WrappedData } from "@/types"`.
