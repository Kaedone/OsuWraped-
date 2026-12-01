import type { ApiMod } from "@/types/osu-api";

/** Канонический порядок модов (как на сайте osu!). Неизвестные моды идут после, по алфавиту. */
export const MOD_ORDER = ["EZ", "NF", "HT", "HR", "SD", "PF", "DT", "NC", "HD", "FL", "SO", "TD"];

/** Моды, которые не считаем: CL ставится всем stable-скорам в lazer-формате. */
const IGNORED = new Set(["CL"]);

/** Для группировки: NC включает DT, PF включает SD. */
const GROUP_ALIAS: Record<string, string> = { NC: "DT", PF: "SD" };

function sortMods(mods: string[]): string[] {
  const rank = (m: string) => {
    const i = MOD_ORDER.indexOf(m);
    return i === -1 ? MOD_ORDER.length : i;
  };
  return [...mods].sort((a, b) => rank(a) - rank(b) || a.localeCompare(b));
}

/** Моды для показа: без CL, в каноническом порядке, NC и PF остаются как есть. */
export function displayMods(mods: ApiMod[]): string[] {
  return sortMods([...new Set(mods.map((m) => m.acronym).filter((a) => !IGNORED.has(a)))]);
}

/** Моды для группировки: без CL, NC→DT, PF→SD, без повторов, в каноническом порядке. */
export function groupMods(mods: ApiMod[]): string[] {
  const set = new Set(
    mods.map((m) => GROUP_ALIAS[m.acronym] ?? m.acronym).filter((a) => !IGNORED.has(a)),
  );
  return sortMods([...set]);
}

/** Ключ комбинации: "HDDT", "" для NM. */
export function modComboKey(mods: ApiMod[]): string {
  return groupMods(mods).join("");
}

/** Множитель скорости: DT/NC 1.5, HT/DC 0.75, или `settings.speed_change` из lazer. */
export function speedMultiplier(mods: ApiMod[]): number {
  for (const m of mods) {
    if (["DT", "NC", "HT", "DC"].includes(m.acronym)) {
      const custom = m.settings?.speed_change;
      if (typeof custom === "number" && custom > 0) return custom;
      return m.acronym === "DT" || m.acronym === "NC" ? 1.5 : 0.75;
    }
  }
  return 1;
}
