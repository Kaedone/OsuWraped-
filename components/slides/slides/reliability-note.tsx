"use client";

import { useId, useState } from "react";
import type { Dictionary } from "@/i18n";
import type { Reliability } from "@/types";
import { cls } from "../cls";

const s = cls("ra-s-");

const RELIABILITY_KEYS = ["estimate", "all_time", "last_90_days"] as const;

/** Какое пояснение показать по нажатию на метку (ключ в dict.reliabilityHint). */
export type ReliabilityHint = Exclude<keyof Dictionary["reliabilityHint"], "open" | "close">;

/**
 * Метка о точности данных («примерно», «за всё время»). Это кнопка: по нажатию открывает
 * пояснение, откуда цифра, и ставит историю на паузу, чтобы его успели прочитать.
 * Для точных данных ничего не рисует.
 * `strong` — крупная залитая метка, когда без неё цифру легко понять неверно.
 */
export function ReliabilityNote({
  reliability,
  dict,
  hint,
  onOpen,
  strong = false,
  below = false,
}: {
  reliability: Reliability | "allModes";
  dict: Dictionary;
  hint?: ReliabilityHint;
  onOpen?: () => void;
  strong?: boolean;
  /** Открывать пояснение под меткой (метка вверху или посреди слайда), а не над ней. */
  below?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const id = useId();
  if (reliability === "exact") return null;
  if (reliability !== "allModes" && !RELIABILITY_KEYS.includes(reliability)) return null;
  const label = dict.reliability[reliability];
  const cls = strong ? `${s.tag} ${s.tagStrong}` : s.tag;
  if (!hint) return <span className={cls}>{label}</span>;
  const t = dict.reliabilityHint;
  return (
    <div className={below ? `${s.note} ${s.below}` : s.note}>
      <button
        type="button"
        className={`${cls} ${s.tagBtn}`}
        aria-expanded={open}
        aria-controls={id}
        title={open ? t.close : t.open}
        onClick={() => {
          if (!open) onOpen?.();
          setOpen(!open);
        }}
      >
        {label}
        <i aria-hidden>{open ? "×" : "?"}</i>
      </button>
      <p id={id} className={s.hint} hidden={!open} role="note">
        {t[hint]}
      </p>
    </div>
  );
}
