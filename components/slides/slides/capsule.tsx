"use client";

import {
  useEffect,
  useEffectEvent,
  useRef,
  useState,
  type FormEvent,
  type KeyboardEvent,
} from "react";
import { createPortal } from "react-dom";
import { fill, formatDate, type Dictionary } from "@/i18n";
import type { ShareConsentText } from "@/i18n/legal";
import { capsuleIdeas } from "../capsule-ideas";
import { slideVars } from "../palette";
import type { SlideProps } from "./types";
import { css, rise, Slide } from "./ui";

const GOALS = 3;
const MAX_LENGTH = 80;
/** Сколько длится анимация запечатывания, мс (см. .ra-s-cap-* в slides.css). */
const SEAL_MS = 3400;

type Phase = "loading" | "compose" | "consent" | "working" | "sealing" | "sealed" | "error";

interface Status {
  sealed: boolean;
  sealedAt: string | null;
  consent: ShareConsentText | null;
}

/**
 * Черновик целей живёт в sessionStorage вкладки: случайный тап мимо поля, жест «назад» или
 * перезагрузка не стирают введённое. Только на этом устройстве и до закрытия вкладки;
 * после запечатывания или удаления капсулы черновик стирается.
 */
function draftKey(data: SlideProps["data"]): string {
  return `ra-capsule-draft:${data.user.id}:${data.year}:${data.ruleset}`;
}

function readDraft(key: string): string[] | null {
  try {
    const raw = window.sessionStorage.getItem(key);
    const v: unknown = raw ? JSON.parse(raw) : null;
    if (!Array.isArray(v)) return null;
    return Array.from({ length: GOALS }, (_, i) =>
      typeof v[i] === "string" ? (v[i] as string).slice(0, MAX_LENGTH) : "",
    );
  } catch {
    return null;
  }
}

function writeDraft(key: string, goals: string[] | null) {
  try {
    if (!goals || goals.every((g) => !g.trim())) window.sessionStorage.removeItem(key);
    else window.sessionStorage.setItem(key, JSON.stringify(goals));
  } catch {
    // Приватный режим или переполнено: просто без черновика.
  }
}

function withLocale(url: string, locale: string): string {
  return `${url}${url.includes("?") ? "&" : "?"}locale=${locale}`;
}

/**
 * Капсула времени «Цели на 2027»: игрок сам пишет 1–3 цели (можно взять подсказку из своей
 * статистики), соглашается на хранение текста и запечатывает их в бутылку. Вскрытие в итогах 2027.
 * Без capsuleUrl (превью соседних слайдов, /dev/slides) показываем только картинку и текст.
 */
export function CapsuleSlide({ data, dict, locale, ui, capsuleUrl }: SlideProps) {
  const t = dict.slides.capsule;
  const [phase, setPhase] = useState<Phase>(capsuleUrl ? "loading" : "compose");
  const [status, setStatus] = useState<Status | null>(null);
  // Слайд капсулы появляется только после действий игрока (история стартует с первого слайда),
  // поэтому на сервере и при гидратации его нет и черновик можно читать прямо при создании.
  const [goals, setGoals] = useState<string[]>(
    () =>
      (capsuleUrl && typeof window !== "undefined" && readDraft(draftKey(data))) ||
      Array.from({ length: GOALS }, () => ""),
  );
  const [reload, setReload] = useState(0);
  const [confirmDiscard, setConfirmDiscard] = useState(false);
  const ideas = capsuleIdeas(data, locale, dict);
  const key = draftKey(data);

  useEffect(() => {
    if (capsuleUrl) writeDraft(key, goals);
  }, [capsuleUrl, key, goals]);

  useEffect(() => {
    if (!capsuleUrl) return;
    const ctrl = new AbortController();
    fetch(withLocale(capsuleUrl, locale), { signal: ctrl.signal, credentials: "same-origin" })
      .then(async (res) => {
        if (!res.ok) throw new Error(String(res.status));
        const s = (await res.json()) as Status;
        setStatus(s);
        setPhase(s.sealed ? "sealed" : "compose");
      })
      .catch((e: unknown) => {
        if (!ctrl.signal.aborted) {
          console.error("capsule load failed", e);
          setPhase("error");
        }
      });
    return () => ctrl.abort();
  }, [capsuleUrl, locale, reload]);

  const filled = goals.map((g) => g.trim()).filter(Boolean);
  const setGoal = (i: number, value: string) =>
    setGoals((g) => g.map((x, k) => (k === i ? value : x)));
  const pick = (idea: string) =>
    setGoals((g) => {
      const free = g.findIndex((x) => !x.trim());
      return g.map((x, k) => (k === (free === -1 ? GOALS - 1 : free) ? idea : x));
    });

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (filled.length > 0 && status?.consent) setPhase("consent");
  };

  const seal = async () => {
    if (!capsuleUrl) return;
    setPhase("working");
    try {
      const url = withLocale(capsuleUrl, locale) + "&consent=1";
      const res = await fetch(url, {
        method: "POST",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ goals: filled }),
      });
      if (res.status === 409) {
        setReload((n) => n + 1);
        return;
      }
      if (!res.ok) throw new Error(String(res.status));
      const s = (await res.json()) as Status;
      setStatus(s);
      writeDraft(key, null);
      const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      setPhase(still ? "sealed" : "sealing");
      if (!still) setTimeout(() => setPhase("sealed"), SEAL_MS);
    } catch (e) {
      console.error("capsule seal failed", e);
      setPhase("error");
    }
  };

  const discard = async () => {
    if (!capsuleUrl) return;
    // Случайный тап не должен стереть капсулу: первый тап только спрашивает.
    if (!confirmDiscard) {
      setConfirmDiscard(true);
      return;
    }
    setConfirmDiscard(false);
    setPhase("working");
    try {
      const res = await fetch(capsuleUrl, { method: "DELETE", credentials: "same-origin" });
      if (!res.ok) throw new Error(String(res.status));
      setGoals(Array.from({ length: GOALS }, () => ""));
      writeDraft(key, null);
      setPhase("loading");
      setReload((n) => n + 1);
    } catch (e) {
      console.error("capsule delete failed", e);
      setPhase("error");
    }
  };

  const done = phase === "sealed";
  const sailing = phase === "sealing";
  const showForm = phase === "compose" || phase === "consent" || phase === "working";

  return (
    <Slide>
      <Sea />
      <p className={`${css.k} ${rise()}`}>{ui.labels.capsule}</p>
      <p className={`${css.big} ${css.bigWrap} ${rise(2)}`} style={{ fontSize: "9.4cqw" }}>
        {done ? t.sealedTitle : t.title}
      </p>
      {!sailing && (
        <p className={`${css.t} ${rise(3)}`}>
          {done && status?.sealedAt
            ? fill(t.sealedBody, { date: formatDate(status.sealedAt, locale) }, locale)
            : t.body}
        </p>
      )}

      {capsuleUrl && showForm && (
        <GoalsForm
          dict={dict}
          goals={goals}
          ideas={ideas}
          busy={phase === "working"}
          canSeal={filled.length > 0}
          onChange={setGoal}
          onPick={pick}
          onSubmit={onSubmit}
        />
      )}
      {capsuleUrl && phase === "loading" && <p className={`${css.t} ${rise(3)}`}>{t.loading}</p>}
      {capsuleUrl && phase === "error" && (
        <div data-no-tap>
          <p className={css.t}>{t.error}</p>
          <div className={css.btns}>
            <button type="button" className={css.b} onClick={() => setReload((n) => n + 1)}>
              ↻
            </button>
          </div>
        </div>
      )}
      {capsuleUrl && done && (
        <div className={css.btns} data-no-tap>
          <button type="button" className={css.b} onClick={discard}>
            {confirmDiscard ? t.discardConfirm : t.discard}
          </button>
        </div>
      )}

      <Bottle phase={phase} />

      {capsuleUrl && phase === "consent" && status?.consent && (
        <Consent consent={status.consent} onAccept={seal} onCancel={() => setPhase("compose")} />
      )}
    </Slide>
  );
}

function GoalsForm({
  dict,
  goals,
  ideas,
  busy,
  canSeal,
  onChange,
  onPick,
  onSubmit,
}: {
  dict: Dictionary;
  goals: string[];
  ideas: string[];
  busy: boolean;
  canSeal: boolean;
  onChange: (i: number, v: string) => void;
  onPick: (idea: string) => void;
  onSubmit: (e: FormEvent) => void;
}) {
  const t = dict.slides.capsule;
  const used = new Set(goals.map((g) => g.trim()));
  return (
    <form className={`${css.capForm} ${rise(3)}`} onSubmit={onSubmit} data-no-tap>
      {goals.map((g, i) => (
        <input
          key={i}
          type="text"
          value={g}
          maxLength={MAX_LENGTH}
          placeholder={t.placeholder}
          aria-label={fill(t.goalLabel, { i: String(i + 1) }, "en")}
          aria-describedby="capsule-hint"
          autoComplete="off"
          enterKeyHint="done"
          onChange={(e) => onChange(i, e.target.value)}
        />
      ))}
      <select
        aria-label={t.pick}
        value=""
        onChange={(e) => {
          if (e.target.value) onPick(e.target.value);
        }}
      >
        <option value="">{t.pickEmpty}</option>
        {ideas.map((idea) => (
          <option key={idea} value={idea} disabled={used.has(idea)}>
            {idea}
          </option>
        ))}
      </select>
      <div className={css.btns}>
        <button type="submit" className={css.a} disabled={!canSeal || busy}>
          {busy ? t.working : t.seal}
        </button>
      </div>
      <p id="capsule-hint" className={css.capHint}>
        {t.hint}
      </p>
    </form>
  );
}

function Consent({
  consent,
  onAccept,
  onCancel,
}: {
  consent: ShareConsentText;
  onAccept: () => void;
  onCancel: () => void;
}) {
  const box = useRef<HTMLDivElement>(null);
  // Фокус вернётся туда, откуда открыли окно (кнопка «Запечатать»), если она ещё доступна.
  useEffect(() => {
    const opener = document.activeElement as HTMLElement | null;
    const player = box.current?.closest<HTMLElement>("[tabindex]");
    return () => {
      const back = opener?.isConnected && !(opener as HTMLButtonElement).disabled ? opener : player;
      back?.focus({ preventScroll: true });
    };
  }, []);
  // Esc закрывает окно, даже если фокус ушёл из него (клик мимо на ПК).
  const onEsc = useEffectEvent((e: globalThis.KeyboardEvent) => {
    if (e.key === "Escape") onCancel();
  });
  useEffect(() => {
    const listener = (e: globalThis.KeyboardEvent) => onEsc(e);
    document.addEventListener("keydown", listener);
    return () => document.removeEventListener("keydown", listener);
  }, []);
  // Tab не выходит за окно (WCAG 2.1.2, APG: modal dialog).
  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key !== "Tab" || !box.current) return;
    const items = box.current.querySelectorAll<HTMLElement>("button:not(:disabled)");
    const first = items[0];
    const last = items[items.length - 1];
    if (!first || !last) return;
    if (e.shiftKey && document.activeElement === first) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && document.activeElement === last) {
      e.preventDefault();
      first.focus();
    }
  };
  // Окно поверх всего экрана (на телефоне во весь экран, на ПК по центру): вне плеера,
  // поэтому цвета слайда передаём сами. Пока открыто, страница под ним не прокручивается.
  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, []);
  const accept = useRef<HTMLButtonElement>(null);
  // Фокус на «Согласен» без прокрутки: иначе текст уезжал вверх и начало было не видно.
  useEffect(() => accept.current?.focus({ preventScroll: true }), []);
  return createPortal(
    <div
      className={css.capOverlay}
      style={slideVars("capsule")}
      data-no-tap
      // Клик по затемнению вокруг окна (ПК) — как «Отмена»: цели остаются в полях.
      onClick={(e) => {
        if (e.target === e.currentTarget) onCancel();
      }}
    >
      <div
        ref={box}
        className={css.capConsent}
        role="dialog"
        aria-modal="true"
        aria-labelledby="capsule-consent-title"
        onKeyDown={onKeyDown}
      >
        <div className={css.capConsentBody}>
          <p id="capsule-consent-title" className={css.capConsentTitle}>
            {consent.title}
          </p>
          {consent.blocks.map((b, i) =>
            "p" in b ? (
              <p key={i}>{b.p}</p>
            ) : "list" in b ? (
              <ul key={i}>
                {b.list.map((x) => (
                  <li key={x}>{x}</li>
                ))}
              </ul>
            ) : null,
          )}
        </div>
        <div className={`${css.btns} ${css.capConsentBtns}`}>
          <button ref={accept} type="button" className={css.a} onClick={onAccept}>
            {consent.accept}
          </button>
          <button type="button" className={css.b} onClick={onCancel}>
            {consent.cancel}
          </button>
        </div>
      </div>
    </div>,
    document.body,
  );
}

/** Две волны внизу слайда: задняя за бутылкой, передняя перед ней. */
function Sea() {
  const d = "M0 14 C25 4 50 24 75 14 S125 4 150 14 S175 20 200 14 V40 H0 Z";
  return (
    <>
      <svg
        className={`${css.capWaves} ${css.capWaveBack}`}
        viewBox="0 0 200 40"
        preserveAspectRatio="none"
        aria-hidden
      >
        <path d={d} />
      </svg>
      <svg
        className={`${css.capWaves} ${css.capWaveFront}`}
        viewBox="0 0 200 40"
        preserveAspectRatio="none"
        aria-hidden
      >
        <path d={d} />
      </svg>
    </>
  );
}

/** Бутылка со свитком и пробкой. Фаза управляет анимацией (slides.css). */
function Bottle({ phase }: { phase: Phase }) {
  const sealedLook = phase === "sealed";
  return (
    <div className={css.capBottle} data-phase={phase} aria-hidden>
      <svg viewBox="0 0 60 120">
        <path
          className={css.capGlass}
          d="M24 14 H36 V30 C36 37 51 41 51 57 V103 C51 110 46 115 40 115 H20 C14 115 9 110 9 103 V57 C9 41 24 37 24 30 Z"
        />
        <path className={css.capShine} d="M16 60 V100" />
        <g className={css.capScroll} style={sealedLook ? { opacity: 1 } : undefined}>
          <rect x="22" y="62" width="16" height="34" rx="3" />
          <path d="M26 70 H34 M26 77 H34 M26 84 H31" />
        </g>
        <rect className={css.capCork} x="23" y="3" width="14" height="12" rx="3" />
      </svg>
    </div>
  );
}
