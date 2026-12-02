import type { Db } from "./client";

/**
 * Миграции схемы. Только добавляем новые в конец, старые не меняем:
 * на проде применённые миграции записаны в schema_migrations.
 */
export const MIGRATIONS: { id: string; statements: string[] }[] = [
  {
    id: "001_init",
    statements: [
      // Готовые итоги. Живут 24 часа; при смене calc_version пересчитываются.
      `CREATE TABLE wrapped_cache (
        user_id bigint NOT NULL,
        ruleset text NOT NULL CHECK (ruleset IN ('osu', 'taiko', 'fruits', 'mania')),
        year integer NOT NULL,
        data jsonb NOT NULL,
        calc_version text NOT NULL,
        created_at timestamptz NOT NULL DEFAULT now(),
        PRIMARY KEY (user_id, ruleset, year)
      )`,
      `CREATE INDEX wrapped_cache_created_at_idx ON wrapped_cache (created_at)`,

      // Сессии входа. Токены хранятся только зашифрованными (шифрует lib/auth).
      `CREATE TABLE sessions (
        id text PRIMARY KEY,
        user_id bigint NOT NULL,
        access_token_enc text NOT NULL,
        refresh_token_enc text NOT NULL,
        access_expires_at timestamptz NOT NULL,
        expires_at timestamptz NOT NULL,
        created_at timestamptz NOT NULL DEFAULT now(),
        last_seen_at timestamptz NOT NULL DEFAULT now()
      )`,
      `CREATE INDEX sessions_user_id_idx ON sessions (user_id)`,
      `CREATE INDEX sessions_expires_at_idx ON sessions (expires_at)`,

      // Кто открывал сайт: по ним cron снимает ежедневную статистику.
      `CREATE TABLE tracked_users (
        user_id bigint NOT NULL,
        ruleset text NOT NULL CHECK (ruleset IN ('osu', 'taiko', 'fruits', 'mania')),
        first_seen_at timestamptz NOT NULL DEFAULT now(),
        last_seen_at timestamptz NOT NULL DEFAULT now(),
        PRIMARY KEY (user_id, ruleset)
      )`,

      // Ежедневные снимки статистики, одна строка в сутки. Хранятся бессрочно.
      `CREATE TABLE stat_snapshots (
        user_id bigint NOT NULL,
        ruleset text NOT NULL CHECK (ruleset IN ('osu', 'taiko', 'fruits', 'mania')),
        snapshot_date date NOT NULL,
        pp double precision NOT NULL,
        global_rank integer,
        country_rank integer,
        play_count integer NOT NULL,
        accuracy double precision NOT NULL,
        play_time integer NOT NULL,
        PRIMARY KEY (user_id, ruleset, snapshot_date)
      )`,

      // Метрики посетителей за год для процентилей «больше, чем у X%» (T13).
      `CREATE TABLE visitor_metrics (
        user_id bigint NOT NULL,
        ruleset text NOT NULL CHECK (ruleset IN ('osu', 'taiko', 'fruits', 'mania')),
        year integer NOT NULL,
        plays integer NOT NULL,
        hours double precision NOT NULL,
        new_top200 integer NOT NULL,
        medals integer NOT NULL,
        updated_at timestamptz NOT NULL DEFAULT now(),
        PRIMARY KEY (user_id, ruleset, year)
      )`,
      `CREATE INDEX visitor_metrics_cohort_idx ON visitor_metrics (ruleset, year)`,

      // Итоги, которые игрок сам опубликовал в ленту (opt-in).
      `CREATE TABLE published (
        user_id bigint NOT NULL,
        ruleset text NOT NULL CHECK (ruleset IN ('osu', 'taiko', 'fruits', 'mania')),
        year integer NOT NULL,
        published_at timestamptz NOT NULL DEFAULT now(),
        PRIMARY KEY (user_id, ruleset, year)
      )`,
      `CREATE INDEX published_feed_idx ON published (year, published_at)`,
    ],
  },
  {
    // Публичная ссылка /s/<токен> (T9): игрок сам публикует итоговую карточку.
    // card: урезанный снимок WrappedData (только то, что рисует карточка), locale: язык картинки
    // для превью ссылки. Старые строки ленты без токена остаются как есть.
    id: "002_share_links",
    statements: [
      `ALTER TABLE published ADD COLUMN token text`,
      `ALTER TABLE published ADD COLUMN card jsonb`,
      `ALTER TABLE published ADD COLUMN locale text`,
      `CREATE UNIQUE INDEX published_token_idx ON published (token)`,
    ],
  },
  {
    // Отдельное согласие на распространение (152-ФЗ ст. 10.1) для ссылки /s/<токен>:
    // когда игрок нажал «Согласен, опубликовать» и какую редакцию текста он видел.
    // Строки без согласия публично не показываются. Стираются вместе со строкой published.
    id: "003_share_consent",
    statements: [
      `ALTER TABLE published ADD COLUMN consent_at timestamptz`,
      `ALTER TABLE published ADD COLUMN consent_version text`,
    ],
  },
  {
    // Капсула времени «Цели на 2027»: игрок сам пишет 1–3 цели, запечатывает их, а вскрывает
    // в итогах 2027. Одна капсула на игрока, режим и год. Текст видит только владелец и
    // только после даты вскрытия. consent_*: согласие на хранение текста и редакция текста.
    id: "004_capsules",
    statements: [
      `CREATE TABLE capsules (
        user_id bigint NOT NULL,
        ruleset text NOT NULL CHECK (ruleset IN ('osu', 'taiko', 'fruits', 'mania')),
        year integer NOT NULL,
        goals jsonb NOT NULL,
        locale text NOT NULL,
        sealed_at timestamptz NOT NULL DEFAULT now(),
        consent_at timestamptz NOT NULL,
        consent_version text NOT NULL,
        PRIMARY KEY (user_id, ruleset, year)
      )`,
    ],
  },
  {
    // Журнал ошибок сервера для мониторинга. Только технические данные: путь без параметров,
    // тип, обезличенный текст, отпечаток. Без id игроков, IP, cookie и токенов. Хранится 30 дней.
    id: "005_error_log",
    statements: [
      `CREATE TABLE error_log (
        fingerprint text PRIMARY KEY,
        kind text NOT NULL,
        path text NOT NULL,
        message text NOT NULL,
        count integer NOT NULL DEFAULT 1,
        first_seen timestamptz NOT NULL DEFAULT now(),
        last_seen timestamptz NOT NULL DEFAULT now(),
        alerted_at timestamptz
      )`,
      `CREATE INDEX error_log_last_seen_idx ON error_log (last_seen)`,
    ],
  },
];

/** Применяет недостающие миграции по порядку. Возвращает id применённых. */
export async function runMigrations(db: Db): Promise<string[]> {
  let done: Set<string>;
  try {
    const rows = await db.query<{ id: string }>(`SELECT id FROM schema_migrations`);
    done = new Set(rows.map((r) => r.id));
  } catch {
    // Первая миграция на пустой базе: таблицы учёта ещё нет.
    await db.query(
      `CREATE TABLE schema_migrations (
        id text PRIMARY KEY,
        applied_at timestamptz NOT NULL DEFAULT now()
      )`,
    );
    done = new Set();
  }
  const applied: string[] = [];
  for (const m of MIGRATIONS) {
    if (done.has(m.id)) continue;
    for (const statement of m.statements) await db.query(statement);
    await db.query(`INSERT INTO schema_migrations (id) VALUES ($1)`, [m.id]);
    applied.push(m.id);
  }
  return applied;
}
