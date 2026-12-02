import type { Locale } from "./locales";
import { INACTIVE_RETENTION_DAYS } from "@/lib/db/erase";
import { fill, formatDate } from "./format";

/**
 * Тексты Политики конфиденциальности и Условий использования (ru/en).
 * Источник: Claude Doc «Reverse Arrow: юридические документы» (тред юриста, 1 декабря 2026).
 * ФИО оператора, почта и регион базы приходят из переменных окружения (lib/env.ts → legalEnv),
 * чтобы личные данные не лежали в публичном репозитории.
 * Меняешь, что и сколько хранит сайт (lib/db), поправь и Политику: она не должна обещать лишнего.
 */

/** Дата редакции документов. Меняй при каждом существенном изменении текста. */
export const LEGAL_EFFECTIVE_DATE = "2026-12-02";

export type LegalBlock =
  { p: string } | { list: string[] } | { table: { head: string[]; rows: string[][] } };

export type LegalSection = { title: string; blocks: LegalBlock[] };

export type LegalDoc = { title: string; effective: string; sections: LegalSection[] };

export type LegalVars = {
  /** ФИО оператора. */
  name: string;
  /** Почта для запросов по данным. */
  email: string;
  /** Адрес сайта, например reversearrow.app. */
  site: string;
  /** Где лежит база, например «Neon Inc., AWS eu-central-1 (Франкфурт)». */
  db: string;
};

export type LegalKind = "privacy" | "terms";

const COOKIES: Record<Locale, LegalBlock> = {
  ru: {
    table: {
      head: ["Cookie", "Зачем", "Срок"],
      rows: [
        ["ra_session", "подписанный id сессии", "30 дней"],
        ["ra_user", "ник для интерфейса", "30 дней"],
        ["osu_oauth_state", "защита входа от подделки", "10 минут"],
        ["lang", "выбранный язык", "1 год"],
      ],
    },
  },
  en: {
    table: {
      head: ["Cookie", "Purpose", "Lifetime"],
      rows: [
        ["ra_session", "signed session id", "30 days"],
        ["ra_user", "username for the interface", "30 days"],
        ["osu_oauth_state", "protects sign-in from forgery", "10 minutes"],
        ["lang", "chosen language", "1 year"],
      ],
    },
  },
};

const PRIVACY: Record<Locale, LegalDoc> = {
  ru: {
    title: "Политика конфиденциальности",
    effective: "Редакция от {date}",
    sections: [
      {
        title: "1. Кто обрабатывает данные",
        blocks: [
          {
            p: "Оператор персональных данных: {name}, физическое лицо, Российская Федерация (далее «мы»). Связь по вопросам данных: {email}. Сайт Reverse Arrow ({site}) неофициальный фанатский проект, не связан с ppy Pty Ltd и Spotify.",
          },
        ],
      },
      {
        title: "2. Какие данные мы получаем",
        blocks: [
          {
            p: "Когда ты входишь через osu!, мы получаем из osu! API с разрешениями identify и public:",
          },
          {
            list: [
              "id и ник в osu!, страну, аватар;",
              "публичную статистику osu!standard: pp, ранг, число игр, точность, время в игре, лучшие скоры, медали, историю ранга;",
              "токены доступа osu! (хранятся только в зашифрованном виде).",
            ],
          },
          {
            p: "Сервер хостинга также видит технические данные запроса: IP-адрес, браузер, время и адрес страницы. Пароль от osu!, почту, чат и список друзей мы не получаем.",
          },
        ],
      },
      {
        title: "3. Зачем и на каком основании",
        blocks: [
          {
            table: {
              head: ["Цель", "Данные", "Основание"],
              rows: [
                [
                  "Вход и сессия",
                  "id, токены, cookies",
                  "исполнение Условий использования (п. 5 ч. 1 ст. 6 152-ФЗ; ст. 6(1)(b) GDPR)",
                ],
                [
                  "Подсчёт и показ итогов года, картинки для шеринга",
                  "статистика, ник, аватар",
                  "то же",
                ],
                [
                  "Ежедневные снимки статистики, чтобы показать изменения за год",
                  "pp, ранг, игры, точность, время",
                  "то же; для ЕС также законный интерес (ст. 6(1)(f) GDPR)",
                ],
                [
                  "Сравнения «больше, чем у X% игроков Reverse Arrow»",
                  "обезличенные сводные показатели",
                  "то же",
                ],
                [
                  "Публичная ссылка на итоговую карточку (только если ты сам её включил)",
                  "ник, аватар, цифры итоговой карточки, язык карточки, случайный код ссылки",
                  "твоё отдельное согласие на распространение: перед включением ссылки ты читаешь его текст и нажимаешь «Согласен, опубликовать» (ст. 10.1 152-ФЗ; ст. 6(1)(a) GDPR). Отозвать согласие можно, выключив ссылку",
                ],
                [
                  "Капсула времени «Цели на 2027» (только если ты сам её запечатал)",
                  "id, текст целей (до 3 по 80 знаков), дата запечатывания, язык",
                  "твоё согласие на хранение текста: перед запечатыванием ты читаешь его и нажимаешь «Согласен, запечатать» (ст. 9 152-ФЗ; ст. 6(1)(a) GDPR). Отозвать можно кнопкой «Достать бутылку и удалить»",
                ],
                [
                  "Безопасность и работа сайта",
                  "технические данные",
                  "законный интерес; ст. 19 152-ФЗ",
                ],
              ],
            },
          },
          {
            p: "Мы не продаём данные, не показываем рекламу, не используем аналитику и трекеры. Решений, которые юридически на тебя влияют, автоматически не принимаем. Чужие итоги сайт не показывает. Исключение одно: если ты сам включишь ссылку на свою итоговую карточку, её увидит любой, у кого есть ссылка. По ссылке видно только карточку: ник, аватар и итоговые цифры года (игры, часы, лучший скор в pp, ранг, любимые моды, медали, карта и маппер года, тип игрока). Помесячная статистика, история ранга и сравнения с другими игроками туда не попадают. Ссылка содержит случайный код, её нельзя угадать, и поисковики её не индексируют. Цели из капсулы времени никто не видит, кроме тебя: ни на ссылке, ни на карточке их нет, а до вскрытия в итогах 2027 их не видишь и ты.",
          },
        ],
      },
      {
        title: "4. Сколько храним",
        blocks: [
          {
            list: [
              "сессия и токены: 30 дней или до выхода;",
              "готовые итоги: 24 часа, потом пересчитываются;",
              "снимки статистики и показатели для сравнений: пока ты пользуешься сайтом; удаляются через {days} дней после последнего визита;",
              "публичная ссылка на карточку: пока ты её не выключишь или не удалишь свои данные; удаляется и через {days} дней после последнего визита вместе с остальными данными;",
              "капсула времени: до вскрытия в итогах 2027 или пока ты её не достанешь и не удалишь; стирается и через {days} дней после последнего визита вместе с остальными данными, так что зайди на сайт в течение 2027 года, и она дождётся;",
              "технические журналы хостинга: по правилам хостинга, обычно не дольше 30 дней.",
            ],
          },
        ],
      },
      {
        title: "5. Кому передаём",
        blocks: [
          { p: "Только сервисам, на которых работает сайт:" },
          { list: ["Vercel Inc. (США), хостинг;", "{db}, хранение базы данных."] },
          {
            p: "Данные обрабатываются за пределами России. Для игроков из ЕС передача в США идёт на основании стандартных договорных условий, которые предоставляет Vercel (ст. 46 GDPR). Также мы обращаемся к osu! API (ppy Pty Ltd, Австралия) от твоего имени.",
          },
        ],
      },
      {
        title: "6. Cookies",
        blocks: [
          {
            p: "Используем только технически необходимые cookies, без них вход не работает. Согласие на них не требуется.",
          },
          COOKIES.ru,
        ],
      },
      {
        title: "7. Твои права",
        blocks: [
          {
            p: "Ты можешь узнать, какие данные о тебе хранятся, исправить их, возразить против обработки или потребовать удаления (ст. 14, 20, 21 152-ФЗ; ст. 15–21 GDPR).",
          },
          {
            p: "Быстрее всего удалить всё кнопкой «Удалить мои данные» на главной: она сразу стирает сессии, итоги, снимки, показатели, публичную ссылку и капсулу времени. Также можно отозвать доступ приложения в настройках osu! (Settings → OAuth).",
          },
          {
            p: "Выключить ссылку на карточку можно в любой момент кнопкой на странице итогов: после этого она перестаёт открываться сразу, а превью в мессенджерах пропадает в течение 5 минут. Копии, которые кто-то уже сохранил или переслал как картинку, мы удалить не можем.",
          },
          {
            p: "Запросы на {email} выполняем в течение 10 рабочих дней. Жалобу можно подать в Роскомнадзор, а жителям ЕС в надзорный орган своей страны.",
          },
        ],
      },
      {
        title: "8. Защита",
        blocks: [
          {
            p: "Соединение только по HTTPS, токены зашифрованы AES-256-GCM, cookies подписаны и недоступны скриптам, доступ к базе только у оператора.",
          },
        ],
      },
      {
        title: "9. Дети",
        blocks: [
          {
            p: "Сайт для владельцев аккаунта osu!. Если тебе меньше 14 лет, пользуйся сайтом с разрешения родителей.",
          },
        ],
      },
      {
        title: "10. Изменения",
        blocks: [
          {
            p: "Новую редакцию публикуем на этой странице с датой. Если изменения существенные, покажем уведомление на сайте.",
          },
        ],
      },
    ],
  },
  en: {
    title: "Privacy Policy",
    effective: "Effective {date}",
    sections: [
      {
        title: "1. Who we are",
        blocks: [
          {
            p: 'The controller is {name}, a private individual in the Russian Federation ("we"). Contact for data questions: {email}. Reverse Arrow ({site}) is an unofficial fan project, not affiliated with ppy Pty Ltd or Spotify.',
          },
        ],
      },
      {
        title: "2. What we collect",
        blocks: [
          {
            p: "When you sign in with osu!, we receive from the osu! API, with the identify and public scopes:",
          },
          {
            list: [
              "your osu! user id, username, country and avatar;",
              "your public osu!standard statistics: pp, rank, play count, accuracy, play time, top scores, medals, rank history;",
              "osu! access tokens (stored encrypted only).",
            ],
          },
          {
            p: "Our hosting provider also sees technical request data: IP address, browser, time and page address. We never receive your osu! password, email, chat or friends list.",
          },
        ],
      },
      {
        title: "3. Why, and on what legal basis",
        blocks: [
          {
            table: {
              head: ["Purpose", "Data", "Legal basis"],
              rows: [
                [
                  "Sign-in and session",
                  "id, tokens, cookies",
                  "performance of our Terms of Use (Art. 6(1)(b) GDPR; Art. 6(1)(5) of Russian Law 152-FZ)",
                ],
                [
                  "Building and showing your year in review, share images",
                  "statistics, username, avatar",
                  "same",
                ],
                [
                  "Daily statistics snapshots to show how your year changed",
                  "pp, rank, plays, accuracy, play time",
                  "same, and legitimate interest (Art. 6(1)(f) GDPR)",
                ],
                [
                  '"More than X% of Reverse Arrow players" comparisons',
                  "aggregated, de-identified figures",
                  "same",
                ],
                [
                  "Public link to your summary card (only if you turn it on)",
                  "username, avatar, the numbers on your summary card, card language, a random link code",
                  'your separate consent to make the data public: before the link is turned on you read its text and press "I agree, publish" (Art. 6(1)(a) GDPR; Art. 10.1 152-FZ). You withdraw it by turning the link off',
                ],
                [
                  'Time capsule "Goals for 2027" (only if you seal it yourself)',
                  "user id, the text of your goals (up to 3, 80 characters each), the sealing date, language",
                  'your consent to store the text: before sealing you read it and press "I agree, seal" (Art. 6(1)(a) GDPR; Art. 9 152-FZ). You withdraw it with the "Take the bottle out and delete" button',
                ],
                ["Security and keeping the site running", "technical data", "legitimate interest"],
              ],
            },
          },
          {
            p: "We do not sell data, show ads, or use analytics or trackers. We make no automated decisions with legal effect on you. The site never shows other players' results, with one exception: if you turn on a link to your own summary card, anyone with that link can see it. The link shows only the card: your username, avatar and the year's headline numbers (plays, hours, best play in pp, rank, favourite mods, medals, map and mapper of the year, player type). Monthly stats, rank history and comparisons with other players are not included. The link contains a random code, can't be guessed, and is not indexed by search engines. Nobody but you can see the goals in your time capsule: they are not on the link or the card, and until it opens in the 2027 recap you can't see them either.",
          },
        ],
      },
      {
        title: "4. How long we keep it",
        blocks: [
          {
            list: [
              "session and tokens: 30 days or until you sign out;",
              "computed results: 24 hours, then recalculated;",
              "statistics snapshots and comparison figures: while you use the site; deleted {days} days after your last visit;",
              "public card link: until you turn it off or delete your data; it is also removed {days} days after your last visit together with everything else;",
              "time capsule: until it opens in the 2027 recap or until you take it out and delete it; it is also erased {days} days after your last visit together with everything else, so visit the site during 2027 and it will wait for you;",
              "hosting logs: per the hosting provider's policy, usually no more than 30 days.",
            ],
          },
        ],
      },
      {
        title: "5. Who we share it with",
        blocks: [
          { p: "Only the services the site runs on:" },
          { list: ["Vercel Inc. (USA), hosting;", "{db}, database storage."] },
          {
            p: "Data is processed outside Russia. For EU users, transfers to the USA rely on the Standard Contractual Clauses offered by Vercel (Art. 46 GDPR). We also call the osu! API (ppy Pty Ltd, Australia) on your behalf.",
          },
        ],
      },
      {
        title: "6. Cookies",
        blocks: [
          {
            p: "We use strictly necessary cookies only; sign-in does not work without them. They do not require consent.",
          },
          COOKIES.en,
        ],
      },
      {
        title: "7. Your rights",
        blocks: [
          {
            p: "You can access, correct, erase or export your data and object to processing (Arts. 15–21 GDPR; Arts. 14, 20, 21 of 152-FZ).",
          },
          {
            p: 'The fastest way to erase everything is the "Delete my data" button on the home page, which immediately removes sessions, results, snapshots, comparison figures, your public card link and your time capsule. You can also revoke the app in your osu! settings (Settings → OAuth).',
          },
          {
            p: "You can turn the card link off at any time with the button on your results page. It stops opening right away, and link previews in messengers disappear within 5 minutes. We can't remove copies that someone has already saved or forwarded as an image.",
          },
          {
            p: "We answer requests sent to {email} within 10 working days. You may complain to Roskomnadzor or, in the EU, to your local supervisory authority.",
          },
        ],
      },
      {
        title: "8. Security",
        blocks: [
          {
            p: "HTTPS only, tokens encrypted with AES-256-GCM, cookies signed and not readable by scripts, database access limited to the controller.",
          },
        ],
      },
      {
        title: "9. Children",
        blocks: [
          {
            p: "The site is for osu! account holders. If you are under the age of digital consent in your country, use it with a parent's permission.",
          },
        ],
      },
      {
        title: "10. Changes",
        blocks: [
          {
            p: "We publish new versions on this page with a date and show a notice on the site for significant changes.",
          },
        ],
      },
    ],
  },
};

const TERMS: Record<Locale, LegalDoc> = {
  ru: {
    title: "Условия использования",
    effective: "Редакция от {date}",
    sections: [
      {
        title: "1. Стороны и принятие",
        blocks: [
          {
            p: "Эти Условия заключаются между тобой и владельцем сайта Reverse Arrow ({site}) (далее «мы»). Владелец сайта: {name}. Нажимая «Войти через osu!», ты принимаешь Условия (ст. 438 ГК РФ). Если не согласен, не входи на сайт.",
          },
        ],
      },
      {
        title: "2. Что это за сайт",
        blocks: [
          {
            p: "Reverse Arrow бесплатно показывает итоги твоего года в osu!standard по данным osu! API и делает картинки для шеринга. Это неофициальный фанатский проект: он не связан с ppy Pty Ltd, не одобрен ею и не связан со Spotify. osu! и логотип osu! принадлежат ppy Pty Ltd.",
          },
        ],
      },
      {
        title: "3. Аккаунт",
        blocks: [
          {
            p: "Вход только через твой аккаунт osu!. Пользуйся своим аккаунтом и соблюдай правила osu! (osu.ppy.sh/legal/Terms). Если тебе меньше 14 лет, пользуйся сайтом с разрешения родителей.",
          },
        ],
      },
      {
        title: "4. Что нельзя",
        blocks: [
          {
            p: "Нельзя пытаться получить чужие данные, ломать или перегружать сайт, автоматически опрашивать его, обходить ограничения osu! API через сайт. За нарушение мы можем закрыть доступ и удалить сессию.",
          },
        ],
      },
      {
        title: "5. Данные",
        blocks: [
          {
            p: "Какие данные мы получаем и как их удалить, описано в Политике конфиденциальности. Удалить все данные можно в любой момент кнопкой «Удалить мои данные».",
          },
        ],
      },
      {
        title: "6. Контент",
        blocks: [
          {
            p: "Статистика и обложки карт принадлежат ppy Pty Ltd, авторам карт и исполнителям. Мы показываем их только как часть твоей личной статистики. Картинку итогов можешь свободно публиковать в соцсетях. Ссылкой на свою карточку тоже можно делиться свободно. Дизайн и тексты сайта принадлежат нам.",
          },
        ],
      },
      {
        title: "7. Без гарантий",
        blocks: [
          {
            p: "Сайт бесплатный и работает «как есть». Цифры считаются по данным osu! API и могут быть неточными или неполными. Сайт может быть недоступен, а сервис закрыт в любой момент.",
          },
        ],
      },
      {
        title: "8. Ответственность",
        blocks: [
          {
            p: "В пределах, допустимых законом, мы не отвечаем за убытки от использования сайта. Это не ограничивает ответственность за умысел и иные случаи, где закон её ограничивать запрещает.",
          },
        ],
      },
      {
        title: "9. Прекращение",
        blocks: [
          {
            p: "Ты можешь перестать пользоваться сайтом и удалить данные в любой момент. Мы можем закрыть сайт, предупредив об этом на главной странице.",
          },
        ],
      },
      {
        title: "10. Изменения",
        blocks: [
          {
            p: "Новую редакцию публикуем на этой странице с датой. Продолжая пользоваться сайтом после изменений, ты принимаешь новую редакцию.",
          },
        ],
      },
      {
        title: "11. Право и споры",
        blocks: [
          {
            p: "Применяется право Российской Федерации. Если ты живёшь в ЕС или другой стране, у тебя сохраняются права, которые дают законы о защите потребителей твоей страны. Споры сначала решаем перепиской на {email}.",
          },
        ],
      },
      { title: "12. Контакты", blocks: [{ p: "{name}, {email}." }] },
    ],
  },
  en: {
    title: "Terms of Use",
    effective: "Effective {date}",
    sections: [
      {
        title: "1. Parties and acceptance",
        blocks: [
          {
            p: 'These Terms are an agreement between you and {name} ("we"), who runs Reverse Arrow ({site}). By pressing "Sign in with osu!" you accept these Terms. If you do not agree, do not sign in.',
          },
        ],
      },
      {
        title: "2. What the site is",
        blocks: [
          {
            p: "Reverse Arrow shows your osu!standard year in review for free, based on osu! API data, and makes images you can share. It is an unofficial fan project, not affiliated with or endorsed by ppy Pty Ltd, and not affiliated with Spotify. osu! and the osu! logo belong to ppy Pty Ltd.",
          },
        ],
      },
      {
        title: "3. Your account",
        blocks: [
          {
            p: "You sign in only with your own osu! account and must follow the osu! Terms of Service (osu.ppy.sh/legal/Terms). If you are under the age of digital consent in your country, use the site with a parent's permission.",
          },
        ],
      },
      {
        title: "4. What you must not do",
        blocks: [
          {
            p: "Do not try to access other people's data, break or overload the site, scrape it automatically, or use it to get around osu! API limits. If you do, we may block access and end your session.",
          },
        ],
      },
      {
        title: "5. Your data",
        blocks: [
          {
            p: 'The Privacy Policy explains what we collect and how to delete it. You can delete all your data at any time with the "Delete my data" button.',
          },
        ],
      },
      {
        title: "6. Content",
        blocks: [
          {
            p: "Statistics and beatmap covers belong to ppy Pty Ltd, beatmap creators and artists; we show them only as part of your personal stats. You are free to post your summary image on social media. You may also share the link to your card freely. The site's design and text belong to us.",
          },
        ],
      },
      {
        title: "7. No warranty",
        blocks: [
          {
            p: 'The site is free and provided "as is". Figures come from the osu! API and may be inaccurate or incomplete. The site may be unavailable, and we may shut it down at any time.',
          },
        ],
      },
      {
        title: "8. Liability",
        blocks: [
          {
            p: "To the extent the law allows, we are not liable for losses arising from use of the site. Nothing here limits liability for intent or anything else the law does not allow us to limit.",
          },
        ],
      },
      {
        title: "9. Ending",
        blocks: [
          {
            p: "You can stop using the site and delete your data at any time. We may close the site with notice on the home page.",
          },
        ],
      },
      {
        title: "10. Changes",
        blocks: [
          {
            p: "We publish new versions on this page with a date. Using the site after a change means you accept the new version.",
          },
        ],
      },
      {
        title: "11. Law and disputes",
        blocks: [
          {
            p: "Russian law applies. If you live in the EU or elsewhere, you keep the rights your local consumer protection laws give you. We first try to settle disputes by email at {email}.",
          },
        ],
      },
      { title: "12. Contact", blocks: [{ p: "{name}, {email}." }] },
    ],
  },
};

/**
 * Согласие на публикацию карточки по ссылке /s/<токен>. По 152-ФЗ показ данных любому
 * человеку это распространение: нужно отдельное согласие (ст. 10.1) с перечнем данных,
 * целью, сроком и способом отзыва (приказ РКН № 18 от 24.02.2021). Показывается отдельным
 * окном перед включением ссылки, с кнопкой accept. Меняешь смысл текста, подними версию:
 * у тех, кто соглашался на старую редакцию, сервер попросит согласие заново при новой публикации.
 */
export const SHARE_CONSENT_VERSION = "2026-12-02";

export type ShareConsentText = {
  version: string;
  title: string;
  blocks: LegalBlock[];
  accept: string;
  cancel: string;
};

const SHARE_CONSENT: Record<Locale, Omit<ShareConsentText, "version">> = {
  ru: {
    title: "Согласие на публикацию карточки по ссылке",
    blocks: [
      {
        p: "Я, владелец аккаунта osu! {username}, разрешаю {name} (оператор сайта {site}, {email}) сделать общедоступными мои персональные данные, перечисленные ниже: показывать их любому, у кого есть ссылка на мою итоговую карточку.",
      },
      { p: "Цель: показать мои итоги {year} года в osu! тем, кому я отправлю ссылку." },
      { p: "Что будет видно по ссылке:" },
      {
        list: [
          "ник в osu! и аватар;",
          "итоговые цифры года: число игр, часы в игре, лучший скор в pp, ранг или топ-процент, любимые моды, число медалей, самая играемая карта, маппер года, тип игрока;",
          "язык карточки.",
        ],
      },
      {
        p: "Что не публикуется: id аккаунта, страна, помесячная статистика, история ранга и сравнения с другими игроками.",
      },
      {
        p: "Где: страница {site}/s/<код> и картинка карточки для превью в мессенджерах. Код случайный, его нельзя угадать, поисковики страницу не индексируют. Сайт не передаёт эти данные никому, кроме хостинга (Vercel) и базы данных, и не использует их для других целей.",
      },
      {
        p: "Срок: пока я не выключу ссылку или не удалю свои данные, но не дольше {days} дней после моего последнего визита на сайт.",
      },
      {
        p: "Отозвать согласие можно в любой момент: кнопкой «Выключить ссылку» на странице итогов, кнопкой «Удалить мои данные» на главной или письмом на {email}. Ссылка перестаёт открываться сразу, превью в мессенджерах пропадает в течение 5 минут. Копии, которые кто-то уже сохранил, сайт удалить не может.",
      },
    ],
    accept: "Согласен, опубликовать",
    cancel: "Отмена",
  },
  en: {
    title: "Consent to publish your card by link",
    blocks: [
      {
        p: "I, the owner of the osu! account {username}, allow {name} (operator of {site}, {email}) to make the personal data listed below public: to show it to anyone who has the link to my summary card.",
      },
      { p: "Purpose: to show my {year} in osu! to the people I send the link to." },
      { p: "What the link shows:" },
      {
        list: [
          "osu! username and avatar;",
          "the year's headline numbers: plays, hours played, best play in pp, rank or top percent, favourite mods, medals, most played map, mapper of the year, player type;",
          "the card's language.",
        ],
      },
      {
        p: "Not published: account id, country, monthly stats, rank history and comparisons with other players.",
      },
      {
        p: "Where: the page {site}/s/<code> and the card image used for link previews in messengers. The code is random and can't be guessed, and search engines don't index the page. The site doesn't pass this data to anyone except its hosting (Vercel) and database, and doesn't use it for anything else.",
      },
      {
        p: "How long: until I turn the link off or delete my data, and no longer than {days} days after my last visit to the site.",
      },
      {
        p: 'You can withdraw this consent at any time: with the "Turn off link" button on your results page, the "Delete my data" button on the home page, or by email to {email}. The link stops opening right away, and messenger previews disappear within 5 minutes. The site can\'t remove copies someone has already saved.',
      },
    ],
    accept: "I agree, publish",
    cancel: "Cancel",
  },
};

/**
 * Текст согласия на публикацию по ссылке с подставленными данными оператора и игрока.
 * Вызывать на сервере (данные оператора в окружении, см. legalEnv) и передать в окно согласия.
 */
export function getShareConsent(
  locale: Locale,
  vars: LegalVars & { username: string; year: number },
): ShareConsentText {
  const doc = SHARE_CONSENT[locale];
  const values = {
    ...vars,
    year: String(vars.year),
    days: String(INACTIVE_RETENTION_DAYS),
  };
  const f = (s: string) => fill(s, values, locale);
  return {
    version: SHARE_CONSENT_VERSION,
    title: doc.title,
    blocks: doc.blocks.map((b): LegalBlock => {
      if ("p" in b) return { p: f(b.p) };
      if ("list" in b) return { list: b.list.map(f) };
      return b;
    }),
    accept: doc.accept,
    cancel: doc.cancel,
  };
}

/**
 * Согласие на хранение текста капсулы времени («Цели на 2027»). Это не публикация: текст
 * видит только игрок и только в итогах 2027. Показывается окном перед запечатыванием.
 * Меняешь смысл текста, подними версию.
 */
export const CAPSULE_CONSENT_VERSION = "2026-12-02";

const CAPSULE_CONSENT: Record<Locale, Omit<ShareConsentText, "version">> = {
  ru: {
    title: "Согласие на хранение капсулы времени",
    blocks: [
      {
        p: "Я, владелец аккаунта osu! {username}, разрешаю {name} (оператор сайта {site}, {email}) хранить текст моих целей на 2027 год, который я написал в капсуле времени.",
      },
      {
        p: "Цель: запечатать цели сейчас и показать их мне в итогах 2027 года, когда бутылка вскроется (запуск 20 декабря 2027).",
      },
      {
        p: "Что хранится: id моего аккаунта osu!, текст целей (до 3 по 80 знаков), дата запечатывания и язык. Пишу только то, что готов доверить сайту: не надо вписывать пароли, контакты и чужие личные данные.",
      },
      {
        p: "Кто видит: только я, и только после вскрытия. До этого текст не видит никто, в том числе я сам. Цели не попадают ни в публичную ссылку, ни в карточку для шеринга. Сайт не передаёт их никому, кроме хостинга (Vercel) и базы данных ({db}), и не использует для других целей.",
      },
      {
        p: "Срок: до вскрытия в итогах 2027 или пока я не достану бутылку и не удалю её, но не дольше {days} дней после моего последнего визита на сайт. Чтобы капсула дождалась, мне нужно зайти на сайт в течение 2027 года.",
      },
      {
        p: "Отозвать согласие можно в любой момент: кнопкой «Достать бутылку и удалить» на слайде капсулы, кнопкой «Удалить мои данные» на главной или письмом на {email}. Текст удаляется сразу и насовсем.",
      },
    ],
    accept: "Согласен, запечатать",
    cancel: "Отмена",
  },
  en: {
    title: "Consent to store your time capsule",
    blocks: [
      {
        p: "I, the owner of the osu! account {username}, allow {name} (operator of {site}, {email}) to store the text of my goals for 2027 that I wrote in the time capsule.",
      },
      {
        p: "Purpose: to seal my goals now and show them to me in the 2027 recap when the bottle opens (launch on 20 December 2027).",
      },
      {
        p: "What is stored: my osu! account id, the text of my goals (up to 3, 80 characters each), the sealing date and language. I will only write what I am happy to trust the site with: no passwords, contact details or other people's personal data.",
      },
      {
        p: "Who sees it: only me, and only after it opens. Until then nobody can see the text, including me. The goals never appear on the public link or the share card. The site doesn't pass them to anyone except its hosting (Vercel) and database ({db}), and doesn't use them for anything else.",
      },
      {
        p: "How long: until it opens in the 2027 recap or until I take the bottle out and delete it, and no longer than {days} days after my last visit to the site. For the capsule to wait for me, I need to visit the site during 2027.",
      },
      {
        p: 'You can withdraw this consent at any time: with the "Take the bottle out and delete" button on the capsule slide, the "Delete my data" button on the home page, or by email to {email}. The text is erased immediately and for good.',
      },
    ],
    accept: "I agree, seal it",
    cancel: "Cancel",
  },
};

/** Текст согласия на хранение капсулы с подставленными данными оператора и игрока. */
export function getCapsuleConsent(
  locale: Locale,
  vars: LegalVars & { username: string; year: number },
): ShareConsentText {
  const doc = CAPSULE_CONSENT[locale];
  const values = { ...vars, year: String(vars.year), days: String(INACTIVE_RETENTION_DAYS) };
  const f = (s: string) => fill(s, values, locale);
  return {
    version: CAPSULE_CONSENT_VERSION,
    title: doc.title,
    blocks: doc.blocks.map((b): LegalBlock => {
      if ("p" in b) return { p: f(b.p) };
      if ("list" in b) return { list: b.list.map(f) };
      return b;
    }),
    accept: doc.accept,
    cancel: doc.cancel,
  };
}

const DOCS: Record<LegalKind, Record<Locale, LegalDoc>> = { privacy: PRIVACY, terms: TERMS };

/** Документ с подставленными ФИО, почтой, адресом сайта, базой, сроком хранения и датой. */
export function getLegalDoc(kind: LegalKind, locale: Locale, vars: LegalVars): LegalDoc {
  const doc = DOCS[kind][locale];
  const values = {
    ...vars,
    days: String(INACTIVE_RETENTION_DAYS),
    date: formatDate(LEGAL_EFFECTIVE_DATE, locale),
  };
  const f = (s: string) => fill(s, values, locale);
  return {
    title: doc.title,
    effective: f(doc.effective),
    sections: doc.sections.map((s) => ({
      title: s.title,
      blocks: s.blocks.map((b): LegalBlock => {
        if ("p" in b) return { p: f(b.p) };
        if ("list" in b) return { list: b.list.map(f) };
        return { table: { head: b.table.head, rows: b.table.rows.map((r) => r.map(f)) } };
      }),
    })),
  };
}
