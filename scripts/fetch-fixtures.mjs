#!/usr/bin/env node
/**
 * Снимает живые ответы osu! API v2 для фикстур в mocks/fixtures/<label>/.
 * Запуск: OSU_CLIENT_ID=... OSU_CLIENT_SECRET=... node scripts/fetch-fixtures.mjs
 *
 * Токен приложения (client credentials) не умеет GET /me, поэтому me.json собираем так:
 * GET /users/{id}/osu + statistics_rulesets из GET /users?ids[]= (это поле есть только там и в /me).
 * Ники заменяются на «fixture_<label>», чтобы в репозитории не лежали чужие имена.
 * Не чаще 1 запроса в секунду.
 */
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";

const PLAYERS = [
  { label: "top100", id: 12952320, note: "топ-100 standard" },
  { label: "rank10k", id: 24872087, note: "~10k standard" },
  { label: "rank200k", id: 27027351, note: "~200k standard" },
  { label: "newbie", id: 40022931, note: "зарегистрирован в 2026" },
  { label: "mania", id: 14022834, note: "играет в основном mania, немного standard" },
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

/** Заменяет ник игрока на метку во всех строках ответа и обнуляет личные поля профиля. */
function anonymize(value, names, alias) {
  if (typeof value === "string") {
    return names.reduce((s, n) => s.split(n).join(alias), value);
  }
  if (Array.isArray(value)) return value.map((v) => anonymize(v, names, alias));
  if (value && typeof value === "object") {
    const out = {};
    for (const [k, v] of Object.entries(value)) out[k] = anonymize(v, names, alias);
    return out;
  }
  return value;
}

function stripPersonal(user) {
  const out = { ...user };
  for (const k of PERSONAL) if (k in out) out[k] = Array.isArray(out[k]) ? [] : null;
  return out;
}

const token = await appToken();
const batch = await get(token, `/users?${PLAYERS.map((p) => `ids[]=${p.id}`).join("&")}`);
const capturedAt = new Date().toISOString();

for (const p of PLAYERS) {
  const fromBatch = batch.users.find((u) => u.id === p.id);
  const user = await get(token, `/users/${p.id}/${MODE}?key=id`);
  const files = {
    "me.json": stripPersonal({
      ...user,
      statistics_rulesets: fromBatch?.statistics_rulesets ?? {},
    }),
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
  for (const [name, data] of Object.entries(files)) {
    await writeFile(
      path.join(dir, name),
      JSON.stringify(anonymize(data, names, alias), null, 2) + "\n",
    );
  }
  await writeFile(
    path.join(dir, "meta.json"),
    JSON.stringify({ label: p.label, note: p.note, mode: MODE, captured_at: capturedAt }, null, 2) +
      "\n",
  );
  console.log(`${p.label}: ok`);
}
