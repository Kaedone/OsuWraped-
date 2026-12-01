# components/card

Картинки итога для шеринга (T7): `ShareCard.tsx` (разметка для next/og) и `render.tsx` (PNG).
Отдаёт их `GET /api/card` (`app/api/card/route.tsx`).

```
/api/card?format=story|og&locale=ru|en&ruleset=osu&year=2026
```

- `story`: 1080×1920 для сторис; `og`: 1200×630 для превью ссылки.
- Данные: итог вошедшего игрока из `wrapped_cache` (ключ user + ruleset + year + `CALC_VERSION`).
  Без входа 401, итог ещё не собран 404. Чужих карточек нет.
- Вне продакшена Vercel можно `&mock=mockTopPlayer` (моки из `mocks/wrapped.ts`), без входа.
- Аватар и обложку топ-карты скачиваем сами (только `a.ppy.sh`, `assets.ppy.sh`, таймаут 3 с):
  если картинка не загрузилась, карточка рисуется без неё.
- Шрифты Dela Gothic One и Onest (подмножества латиница + кириллица, TTF, лицензии OFL в
  `fonts/`). Цвета в `theme.ts` берутся из `components/slides/palette.ts` (слайд «Итог»), там же
  сверены с `--ra-*` в `app/globals.css` тестом. Цифры карточки те же, что на итоговом слайде
  (`components/slides/summary-stats.ts`).

Кнопка «Поделиться» живёт в итоговом слайде (`components/slides/slides/share-button.tsx`):
передай плееру `cardUrl="/api/card"`. Картинка грузится при показе слайда; если браузер умеет
делиться файлами (Web Share API), кнопка «Поделиться», иначе «Скачать» PNG.
