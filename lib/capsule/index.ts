import { CAPSULE_CONSENT_VERSION } from "@/i18n/legal";
import type { Db } from "@/lib/db/client";
import { deleteCapsule, getCapsule, sealCapsule, type Capsule } from "@/lib/db/capsules";
import type { Ruleset } from "@/types/osu-api";

/**
 * Капсула времени «Цели на 2027»: игрок сам пишет 1–3 цели и запечатывает их, а в итогах 2027
 * (запуск 20 декабря 2027) бутылка вскрывается. Раньше текст не отдаём никому, даже владельцу.
 * Хранится только в таблице capsules; «удалить мои данные», кнопка «Достать бутылку и удалить»
 * и очистка неактивных стирают её. Публичных страниц и карточек с целями нет.
 */

export type CapsuleKey = { userId: number; ruleset: Ruleset; year: number };

export const CAPSULE_MIN_GOALS = 1;
export const CAPSULE_MAX_GOALS = 3;
export const CAPSULE_GOAL_MAX_LENGTH = 80;

/** Когда бутылку можно вскрыть: день запуска итогов 2027. */
export const CAPSULE_OPENS_AT = new Date("2027-12-20T00:00:00Z");

export function isCapsuleOpen(now: Date = new Date()): boolean {
  return now.getTime() >= CAPSULE_OPENS_AT.getTime();
}

const CONTROL_CHARS = /[\u0000-\u001f\u007f-\u009f\u2028\u2029\u202a-\u202e\u2066-\u2069]/g;

/**
 * Чистит цели игрока: пробелы по краям и повторные пробелы, без управляющих символов,
 * пустые и повторы выбрасываем. null, если вышло не 1–3 цели или цель длиннее 80 знаков.
 */
export function cleanGoals(input: unknown): string[] | null {
  if (!Array.isArray(input) || input.length > CAPSULE_MAX_GOALS * 2) return null;
  const goals: string[] = [];
  for (const raw of input) {
    if (typeof raw !== "string") return null;
    const goal = raw.replace(CONTROL_CHARS, " ").replace(/\s+/g, " ").trim();
    if (!goal) continue;
    if ([...goal].length > CAPSULE_GOAL_MAX_LENGTH) return null;
    if (!goals.includes(goal)) goals.push(goal);
  }
  if (goals.length < CAPSULE_MIN_GOALS || goals.length > CAPSULE_MAX_GOALS) return null;
  return goals;
}

export type SealResult =
  | { kind: "ok"; capsule: Capsule }
  | { kind: "invalid" }
  | { kind: "consent_required" }
  | { kind: "already_sealed" };

/** Запечатывает капсулу. consent: игрок нажал «Согласен» под текущей редакцией текста. */
export async function sealMyCapsule(
  db: Db,
  key: CapsuleKey,
  opts: { goals: unknown; locale: string; consent: boolean; now?: Date },
): Promise<SealResult> {
  if (!opts.consent) return { kind: "consent_required" };
  const goals = cleanGoals(opts.goals);
  if (!goals) return { kind: "invalid" };
  const sealed = await sealCapsule(
    db,
    key,
    { goals, locale: opts.locale, consentVersion: CAPSULE_CONSENT_VERSION },
    opts.now,
  );
  if (!sealed) return { kind: "already_sealed" };
  const capsule = await getCapsule(db, key);
  return capsule ? { kind: "ok", capsule } : { kind: "already_sealed" };
}

/** Что видит владелец: дата запечатывания и, только после вскрытия, сами цели. */
export interface CapsuleView {
  sealed: boolean;
  sealedAt: Date | null;
  opensAt: Date;
  open: boolean;
  goals: string[] | null;
}

export async function viewMyCapsule(
  db: Db,
  key: CapsuleKey,
  now: Date = new Date(),
): Promise<CapsuleView> {
  const capsule = await getCapsule(db, key);
  const open = isCapsuleOpen(now);
  return {
    sealed: capsule != null,
    sealedAt: capsule?.sealedAt ?? null,
    opensAt: CAPSULE_OPENS_AT,
    open,
    goals: capsule && open ? capsule.goals : null,
  };
}

/** Достать бутылку и удалить: стирает капсулу насовсем. */
export function discardMyCapsule(db: Db, key: CapsuleKey): Promise<void> {
  return deleteCapsule(db, key);
}
