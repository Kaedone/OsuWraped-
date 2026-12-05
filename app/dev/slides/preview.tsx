"use client";

import { useState } from "react";
import { StoryPlayer } from "@/components/slides";
import { LOCALES, type Locale } from "@/i18n";
import { allMocks } from "@/mocks/wrapped";
import type { WrappedData } from "@/types";

type MockName = keyof typeof allMocks;

const LABELS: Record<MockName, string> = {
  mockTopPlayer: "Топ-игрок",
  mockAveragePlayer: "Средний",
  mockNewbie: "Новичок",
  mockLongNames: "Длинные имена",
};

/**
 * У моков выдуманные мапсеты, их превью и обложек не существует. Для проверки
 * музыки и фонов подменяем ссылки на настоящие мапсеты osu!. Сами beatmapsetId не трогаем,
 * иначе плейлист «склеится» с картами топ-плея и любимой карты.
 */
const REAL_SETS: Record<string, string> = {
  "900001": "39804",
  "900002": "1919312",
  "900010": "1919312",
  "900011": "39804",
  // Плейлист: настоящих превью две, чередуем их, чтобы в /dev/slides был слышен переход.
  "900003": "1919312",
  "900004": "39804",
  "900005": "1919312",
  "900006": "39804",
  "900007": "1919312",
  "900012": "39804",
  "900013": "1919312",
  "900014": "39804",
};

function withRealMaps(d: WrappedData): WrappedData {
  const json = JSON.stringify(d).replace(
    /(\/(?:preview|beatmaps)\/)(9000(?:0[1-7]|1[0-4]))\b/g,
    (_, path: string, id: string) => path + REAL_SETS[id],
  );
  return JSON.parse(json) as WrappedData;
}

export function SlidesPreview() {
  const [name, setName] = useState<MockName>("mockTopPlayer");
  const [locale, setLocale] = useState<Locale>("ru");
  const select = "rounded-full bg-black/50 px-2 py-1 text-zinc-100";
  return (
    <main className="flex min-h-dvh items-center justify-center sm:py-6">
      <div className="fixed top-6 left-3 z-50 flex gap-1 text-xs sm:top-4 sm:left-4">
        <select
          aria-label="Мок"
          value={name}
          onChange={(e) => setName(e.target.value as MockName)}
          className={select}
        >
          {(Object.keys(allMocks) as MockName[]).map((n) => (
            <option key={n} value={n}>
              {LABELS[n]}
            </option>
          ))}
        </select>
        <select
          aria-label="Язык"
          value={locale}
          onChange={(e) => setLocale(e.target.value as Locale)}
          className={select}
        >
          {LOCALES.map((l) => (
            <option key={l} value={l}>
              {l}
            </option>
          ))}
        </select>
      </div>
      <StoryPlayer
        key={`${name}-${locale}`}
        data={withRealMaps(allMocks[name])}
        locale={locale}
        cardUrl={`/api/card?mock=${name}`}
        capsuleUrl="/api/capsule?ruleset=osu"
      />
    </main>
  );
}
