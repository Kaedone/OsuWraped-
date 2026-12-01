/**
 * Живые ответы osu! API v2 для 5 игроков (снято scripts/fetch-fixtures.mjs).
 * Только для тестов и серверного кода: читает файлы с диска.
 */
import { readFileSync } from "node:fs";
import path from "node:path";
import type { ApiMe, ApiMostPlayed, ApiScore } from "@/types";

export const FIXTURE_LABELS = ["top100", "rank10k", "rank200k", "newbie", "mania"] as const;
export type FixtureLabel = (typeof FIXTURE_LABELS)[number];

/** Событие из GET /users/{id}/recent_activity (тип контракта пока нет, поля по факту). */
export interface ApiEvent {
  id: number;
  created_at: string;
  type: string; // "rank", "achievement", "rankLost", "beatmapsetUpload", ...
  mode?: string;
  rank?: number;
  scoreRank?: string;
  achievement?: { id: number; name: string; slug: string; grouping: string; mode: string | null };
  beatmap?: { title: string; url: string };
}

export interface Fixture {
  label: FixtureLabel;
  note: string;
  captured_at: string;
  /** GET /users/{id}/osu + statistics_rulesets (то, что вернёт GET /me/osu). */
  me: ApiMe;
  /** scores/best offset 0 и 100 подряд, до 200 шт. */
  best: ApiScore[];
  mostPlayed: ApiMostPlayed[];
  firsts: ApiScore[];
  recentActivity: ApiEvent[];
}

const DIR = path.join(process.cwd(), "mocks", "fixtures");

function read<T>(label: FixtureLabel, file: string): T {
  return JSON.parse(readFileSync(path.join(DIR, label, file), "utf8")) as T;
}

export function loadFixture(label: FixtureLabel): Fixture {
  const meta = read<{ note: string; captured_at: string }>(label, "meta.json");
  return {
    label,
    note: meta.note,
    captured_at: meta.captured_at,
    me: read<ApiMe>(label, "me.json"),
    best: [
      ...read<ApiScore[]>(label, "scores-best-0.json"),
      ...read<ApiScore[]>(label, "scores-best-100.json"),
    ],
    mostPlayed: read<ApiMostPlayed[]>(label, "most-played.json"),
    firsts: read<ApiScore[]>(label, "scores-firsts.json"),
    recentActivity: read<ApiEvent[]>(label, "recent-activity.json"),
  };
}
