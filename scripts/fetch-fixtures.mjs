#!/usr/bin/env node
/**
 * Снимает живые ответы osu! API v2 для фикстур в mocks/fixtures/<label>/.
 * Запуск: OSU_CLIENT_ID=... OSU_CLIENT_SECRET=... node scripts/fetch-fixtures.mjs
 *
 * Токен приложения (client credentials) не умеет GET /me, поэтому me.json собираем так:
 * GET /users/{id}/osu + statistics_rulesets из GET /users?ids[]= (это поле есть только там и в /me).
 * Профили обезличены (см. anonymize): ник → «fixture_<label>», id игрока → 91000xx, аватар,
 * обложка, команда и личные поля → заглушки. Репозиторий публичный.
 * Не чаще 1 запроса в секунду.
 */
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";

const PLAYERS = [
  { label: "top100", id: 12952320, fakeId: 9100001, note: "топ-100 standard" },
  { label: "rank10k", id: 24872087, fakeId: 9100002, note: "~10k standard" },
  { label: "rank200k", id: 27027351, fakeId: 9100003, note: "~200k standard" },
  { label: "newbie", id: 40022931, fakeId: 9100004, note: "зарегистрирован в 2026" },
  {
    label: "mania",
    id: 14022834,
    fakeId: 9100005,
    note: "играет в основном mania, немного standard",
  },
];
const MODE = "osu";
const API = "https://osu.ppy.sh/api/v2";
const HEADERS = { Accept: "application/json", "x-api-version": "20240529" };
const OUT = path.join(import.meta.dirname, "..", "mocks", "fixtures");

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function appToken() {
  const res = await fetch("https://osu.ppy.sh/oauth/token", {
    method: "POST",
    headers: { Accept: "application/json", "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      client_id: process.env.OSU_CLIENT_ID ?? "",
      client_secret: process.env.OSU_CLIENT_SECRET ?? "",
      grant_type: "client_credentials",
      scope: "public",
    }),
  });
  if (!res.ok) throw new Error(`token: HTTP ${res.status}`);
  return (await res.json()).access_token;
}

let last = 0;
async function get(token, p) {
  const wait = last + 1000 - Date.now();
  if (wait > 0) await sleep(wait);
  last = Date.now();
  const res = await fetch(API + p, { headers: { ...HEADERS, Authorization: `Bearer ${token}` } });
  if (res.status === 429) {
    await sleep(Number(res.headers.get("retry-after") ?? 5) * 1000);
    return get(token, p);
  }
  if (!res.ok) throw new Error(`${p}: HTTP ${res.status}`);
  return res.json();
}

/** Личные поля профиля, которые для итогов не нужны: в фикстурах обнуляем. */
const PERSONAL = [
  "page",
  "discord",
  "twitter",
  "website",
  "interests",
  "location",
  "occupation",
  "title",
  "title_url",
  "previous_usernames",
];

const AVATAR_STUB = "https://osu.ppy.sh/images/layout/avatar-guest@2x.png";
const COVER_STUB = "https://osu.ppy.sh/images/headers/profile-covers/c1.jpg";

/**
 * Обезличивает ответ: ник (и старые ники) → метка во всех строках, id игрока → фиктивный
 * (в полях id/user_id и в ссылках вида /users/{id}), аватар и обложка профиля → заглушки,
 * команда → заглушка. Скоры, карты, мапсеты и мапперы остаются как есть.
 */
function anonymize(value, ctx, key) {
  if (typeof value === "string") {
    if (key === "avatar_url") return AVATAR_STUB;
    let out = ctx.names.reduce((s, n) => s.split(n).join(ctx.alias), value);
    out = out.replace(new RegExp(`(?<!\\d)${ctx.id}(?!\\d)`, "g"), String(ctx.fakeId));
    return out;
  }
  if (typeof value === "number") {
    return (key === "id" || key === "user_id") && value === ctx.id ? ctx.fakeId : value;
  }
  if (Array.isArray(value)) return value.map((v) => anonymize(v, ctx, key));
  if (value && typeof value === "object") {
    if (key === "team") return { id: 1, name: "Fixture Team", short_name: "FIX", flag_url: null };
    if (key === "cover") return { url: COVER_STUB, custom_url: null, id: null };
    const out = {};
    // Личные поля чистим только у объектов-игроков: у мапсетов тоже есть title.
    const isUser = "username" in value;
    for (const [k, v] of Object.entries(value)) {
      const personal = isUser && PERSONAL.includes(k);
      out[k] = personal ? (Array.isArray(v) ? [] : null) : anonymize(v, ctx, k);
    }
    if ("cover_url" in out) out.cover_url = COVER_STUB;
    return out;
  }
  return value;
}

const token = await appToken();
const batch = await get(token, `/users?${PLAYERS.map((p) => `ids[]=${p.id}`).join("&")}`);
const capturedAt = new Date().toISOString();

for (const p of PLAYERS) {
  const fromBatch = batch.users.find((u) => u.id === p.id);
  const user = await get(token, `/users/${p.id}/${MODE}?key=id`);
  const files = {
    "me.json": { ...user, statistics_rulesets: fromBatch?.statistics_rulesets ?? {} },
    "scores-best-0.json": await get(
      token,
      `/users/${p.id}/scores/best?mode=${MODE}&limit=100&offset=0`,
    ),
    "scores-best-100.json": await get(
      token,
      `/users/${p.id}/scores/best?mode=${MODE}&limit=100&offset=100`,
    ),
    "most-played.json": await get(token, `/users/${p.id}/beatmapsets/most_played?limit=100`),
    "scores-firsts.json": await get(token, `/users/${p.id}/scores/firsts?mode=${MODE}&limit=100`),
    "recent-activity.json": await get(token, `/users/${p.id}/recent_activity?limit=100`),
  };
  const dir = path.join(OUT, p.label);
  await mkdir(dir, { recursive: true });
  const alias = `fixture_${p.label}`;
  const names = [user.username, ...(user.previous_usernames ?? [])].filter((n) => n.length >= 3);
  const ctx = { names, alias, id: p.id, fakeId: p.fakeId };
  for (const [name, data] of Object.entries(files)) {
    await writeFile(path.join(dir, name), JSON.stringify(anonymize(data, ctx), null, 2) + "\n");
  }
  await writeFile(
    path.join(dir, "meta.json"),
    JSON.stringify({ label: p.label, note: p.note, mode: MODE, captured_at: capturedAt }, null, 2) +
      "\n",
  );
  console.log(`${p.label}: ok`);
}
