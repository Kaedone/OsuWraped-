# lib/stats

Чистые функции «сырые ответы osu! API → WrappedData» (T4) и сравнения «среди открывших сайт» (T13).
Ничего не запрашивают сами, не читают часы и базу: всё приходит аргументами.

## Как вызывать (сборка /api/wrapped)

```ts
import { buildWrapped, neededUserIds, visitorMetrics, withComparisons } from "@/lib/stats";

const input = {
  year: 2026,
  ruleset,
  now: new Date(),
  me,
  best,
  mostPlayed,
  firstsCount,
  medalCatalog,
};
// ники гостевых мапперов (не больше 3 id) одним GET /users?ids[]=…
input.userNames = await fetchNames(neededUserIds(input));

let data = buildWrapped(input); // сравнения = null
await saveVisitorMetrics(visitorMetrics(data)); // таблица метрик (T5)
data = withComparisons(data, await loadSamples(year, ruleset)); // значения ДРУГИХ посетителей
```

`CALC_VERSION` надо поднимать при любом изменении результата: кэш пересчитается.

## Правила (из заметки по API)

| Что                  | Правило                                                                                                                                                          |
| -------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Игры за год          | сумма `monthly_playcounts` за год, **все режимы вместе**; `rulesetShare` = доля режима в `play_count` всех режимов. UI подписывает «во всех режимах», если < 0.9 |
| Прошлый год          | `null`, если игрок зарегистрирован в этом году                                                                                                                   |
| Часы                 | игры за год × `rulesetShare` × `play_time / play_count` режима; фолбэк: средняя длина топ-скоров                                                                 |
| Топ-плей, новые топы | скоры с `ended_at` в году (UTC) среди топ-200, режим = параметр                                                                                                  |
| Моды                 | без CL; для группировки NC→DT, PF→SD; порядок `EZ NF HT HR SD PF DT NC HD FL SO TD`; `""` = NM. В `best.mods` NC остаётся NC                                     |
| Твоя карта           | первая из `most_played` с `beatmap.mode === ruleset` (за всё время)                                                                                              |
| Маппер и артист года | по скорам года, минимум 2 карты; маппер = маппер сложности (гость тоже). Ник гостя берётся из `userNames`; не запросили — маппера не показываем                  |
| Ранг                 | `history90` ровно 90 значений; `change90` = ранг сейчас − первый ненулевой за 90 дней; «топ N%» = `global_rank_percent × 100`, 3 значащие цифры                  |
| Медали               | `achieved_at` в году; 3 самые редкие по каталогу `data/medals.json`, в процентах                                                                                 |

Пустые данные:

- игр за год < 50 → `isShortVersion`, слайды только `intro`, `plays`, `summary` (остальные блоки null);
- нет скоров года в топ-200 → нет слайдов 5, 6, 7, 9, 12;
- `is_ranked = false` или вся история из нулей → нет слайда 10;
- нет медалей года → нет слайда 11.

## Архетипы

`archetypes.ts`, конфиг `ARCHETYPES[ruleset]`. Признаки (`avgBpm` с учётом скорости, `avgLength`,
доли модов, точность, …) считаются по скорам года. У каждого архетипа `score(traits)`, где 1 = порог;
побеждает максимум ≥ 1, иначе `fallback`. Id совпадают со словарём i18n:
`speedDemon`, `aimFarmer`, `marathoner`, `precisionSurgeon`, `hiddenEnjoyer`, `explorer` (запасной).
Для taiko/fruits/mania пока только общие архетипы.

## Сравнения (T13)

`percentiles.ts`: перцентиль = доля других посетителей со значением строго меньше, вниз до целого.
Выборка < 200 → `null`; перцентиль < 50 → `withComparisons` тоже ставит `null` (только позитивные
формулировки). Метрики: игры, часы, новые топы (`newInTop200`), медали. Ранг не сравниваем: «топ N%» точно из API.

## Тесты

- `stats.test.ts`: правила на синтетических данных (`test-data.ts`);
- `fixtures.test.ts`: живые фикстуры 5 игроков (`mocks/fixtures`) + `contractProblems`;
- `percentiles.test.ts`: сравнения.
