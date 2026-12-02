import type { Dictionary } from "./en";

/** Русский словарь. Форма та же, что у английского: TypeScript проверит, что ключи совпадают. */
export const ru: Dictionary = {
  meta: {
    title: "Reverse Arrow: твой год в osu! 2026",
    description: "Переиграй свой год. Твой 2026 в osu! в виде сторис, которой можно поделиться.",
  },
  brand: {
    name: "Reverse Arrow",
    tagline: "твой год в osu! 2026",
    slogan: "Переиграй свой год.",
  },
  rulesets: {
    osu: "osu!standard",
    taiko: "osu!taiko",
    fruits: "osu!catch",
    mania: "osu!mania",
  },
  home: {
    lead: "Твой 2026 в osu! в виде сторис: карты, часы, лучший скор, моды и то, каким игроком ты стал.",
    login: "Войти через osu!",
    loginHint: "Попади в свой год.",
    privacy:
      "Мы видим только публичный профиль osu! и никогда не видим пароль. Свои данные можно удалить в любой момент.",
    languageLabel: "Язык",
    greeting: "Привет, {name}!",
    greetingNoName: "Привет!",
    signedInBody: "Ты вошёл. Твой год готов.",
    openYear: "Смотреть мои итоги",
    logout: "Выйти",
    deleteData: "Удалить мои данные",
    deleteExplain:
      "Мы выйдем из аккаунта, отзовём доступ к твоему профилю osu! и сотрём всё, что о тебе сохранили. Отменить это нельзя.",
    deleteConfirm: "Да, удалить всё",
    consent: "Входя через osu!, ты принимаешь {terms} и {privacy}.",
    consentTerms: "Условия использования",
    consentPrivacy: "Политику конфиденциальности",
    deleted: "Готово. Твои данные удалены.",
  },
  legal: {
    back: "На главную",
    notSet: "[не указано]",
  },
  footer: {
    disclaimer: "Неофициальный фанатский проект. Не связан с ppy Pty Ltd и Spotify.",
    privacy: "Политика конфиденциальности",
    terms: "Условия использования",
  },
  share: {
    pageTitle: "Год {name} в osu! {year}",
    pageDescription: "А какой год был у тебя? Переиграй свой 2026 в osu!",
    heading: "А какой год был у тебя?",
    lead: "Это 2026 год игрока {name} в osu! Теперь твоя очередь.",
    cta: "Узнать свой",
    cardAlt: "Карточка: год {name} в osu! {year}",
    notFoundTitle: "Ссылка выключена",
    notFoundBody:
      "Игрок убрал её или удалил свои данные. Свой год можно посмотреть в любой момент.",
  },
  loading: {
    title: "Собираем твой год…",
    phrases: [
      "Считаем твои миссы…",
      "Ищем тот самый слайдербрейк…",
      "Разогреваем запястье…",
      "Каждый клик на счету.",
    ],
    slow: "osu! сейчас загружен. Это может занять до минуты.",
  },
  errors: {
    cancelled: {
      title: "Вход отменён",
      body: "Ничего страшного. Когда будешь готов, войди через osu!, и мы соберём твой год.",
    },
    expired: {
      title: "Сессия истекла",
      body: "Войди через osu! ещё раз, и продолжим с того же места.",
    },
    unavailable: {
      title: "osu! не отвечает",
      body: "Серверы osu! сейчас заняты или недоступны. Попробуй через минуту.",
    },
    invalid: {
      title: "Вход не получился",
      body: "Что-то пошло не так по дороге из osu!. Попробуй ещё раз.",
    },
    retry: "Попробовать снова",
    dismiss: "Закрыть",
  },
  reliability: {
    estimate: "примерно",
    all_time: "за всё время",
    last_90_days: "за последние 90 дней",
    allModes: "во всех режимах osu!",
  },
  comparison: {
    moreThan: "Больше, чем у {x}% игроков Reverse Arrow.",
    top: "Ты в топ-{y}% игроков Reverse Arrow.",
  },
  units: {
    maps: ["карту", "карты", "карт"],
    hours: ["час", "часа", "часов"],
    days: ["сутки", "суток", "суток"],
    times: ["раз", "раза", "раз"],
    spots: ["позицию", "позиции", "позиций"],
    newMedals: ["новая медаль", "новые медали", "новых медалей"],
  },
  months: [
    "Январь",
    "Февраль",
    "Март",
    "Апрель",
    "Май",
    "Июнь",
    "Июль",
    "Август",
    "Сентябрь",
    "Октябрь",
    "Ноябрь",
    "Декабрь",
  ],
  slides: {
    intro: { title: "{name}, твой 2026 в osu! готов.", body: "Жми, чтобы начать." },
    plays: {
      title: "Ты сыграл {maps}.",
      body: "На {delta}% больше, чем в 2025.",
      bodyDown: "Каждая была твоим выбором.",
    },
    peakMonth: { title: "{month} был твоим месяцем.", body: "{maps} за 30 дней." },
    hours: { title: "Примерно {hours} в osu!", body: "Это {days} на одном дыхании." },
    topPlay: { title: "Твой лучший скор 2026.", body: "{pp}pp · {mods} · {acc}% · {date}" },
    newTopPlays: {
      title: "{n} из твоих топ-100 поставлены в этом году.",
      body: "Год роста, без вопросов.",
    },
    mods: { title: "{mods} в {p}% твоих топов.", body: "Ты знаешь, чего хочешь." },
    mostPlayed: { title: "Ты сыграл её {times}.", body: "Карта, которую ты знаешь наизусть." },
    favourites: {
      title: "Твой маппер года: {mapper}.",
      body: "А в наушниках чаще всех был {artist}.",
    },
    rank: {
      title: "Твой ранг: #{rank}.",
      body: "За 90 дней ты поднялся на {spots}.",
      peak: "Новый личный рекорд: #{peak}.",
      topAll: "Ты в топ-{y}% всех игроков {mode}.",
      bodyDown: "Пик в этом году: #{peak}. Есть куда вернуться.",
    },
    medals: {
      title: "{medals} в 2026.",
      body: "Самая редкая: {medal}, она есть у {r}% игроков.",
      comparisonPrefix: "Больше медалей, чем у {x}% игроков Reverse Arrow.",
    },
    archetype: { title: "Ты {archetype}.", body: "{why}" },
    summary: {
      title: "Твой 2026 в osu!",
      body: "Карт {n} · ~{h} ч · лучший скор {pp}pp · {archetype}",
      download: "Скачать",
      share: "Поделиться",
    },
    short: {
      title: "В этом году osu! скучал по тебе.",
      body: "Карты ждут.",
    },
    noMods: "Без модов",
  },
  archetypes: {
    speedDemon: { name: "скоростной демон", why: "DT в большинстве твоих топов." },
    aimFarmer: { name: "аим-фермер", why: "Прыжковые карты и много pp." },
    marathoner: { name: "марафонец", why: "Длинные карты тебя не пугают." },
    precisionSurgeon: { name: "точный хирург", why: "Средняя точность 98%+." },
    hiddenEnjoyer: { name: "вечный HD", why: "HD почти на каждой карте." },
    explorer: { name: "исследователь", why: "Столько разных мапперов." },
  },
};
