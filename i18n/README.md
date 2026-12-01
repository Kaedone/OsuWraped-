# i18n

Словари ru/en: все тексты интерфейса и слайдов. Задача T8.

- `dictionaries/en.ts`: основной словарь и тип `Dictionary`; `ru.ts` обязан повторять его форму.
  Тексты слайдов и фразы загрузки взяты из документа нейминга (тред «Подобрать название»).
- `locales.ts`: язык по cookie `lang` → `Accept-Language` → английский.
- `server.ts`: `getRequestLocale()` для серверных компонентов (вызывать внутри `<Suspense>`).
- `format.ts`: `fill()` для подстановок `{x}`, `formatNumber()`, `formatDate()`, `count()` с
  множественным числом (формы в `units`).
- `comparison.ts`: `comparisonLine()` (сравнение только среди игроков сайта): ниже 50% и при выборке < 200
  строку не показываем, дальше «больше, чем у X% игроков Reverse Arrow» / «топ-Y% игроков Reverse Arrow».
  «Топ-Y% всех игроков режима» только для точного топа по рангу: `slides.rank.topAll`.

Пример для слайда:

```ts
const dict = getDictionary(locale);
fill(dict.slides.plays.title, { maps: count(data.plays.total, locale, dict.units.maps) }, locale);
```

Слово Wrapped в текстах запрещено (тест проверяет).
