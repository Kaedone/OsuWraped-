"use client";

/**
 * Плеер сторис 9:16 для итога года.
 *
 * Управление: тап справа (2/3 ширины) дальше, слева назад, удержание пауза;
 * клавиши ←/→, пробел пауза, M звук. До первого тапа стоим на интро: браузеры
 * запускают звук только после действия пользователя.
 *
 * На экранах от 1024 px — раскладка «Лента» (design/desktop/PLAN-lenta.md): вокруг живого
 * плеера неинтерактивные превью соседних слайдов, фон страницы цветом слайда, точки снизу.
 * Живой слайд один: таймер, звук, тапы и клавиши только у него.
 */

import {
  useEffect,
  useEffectEvent,
  useReducer,
  useRef,
  useState,
  useSyncExternalStore,
  type CSSProperties,
  type PointerEvent,
  type ReactNode,
} from "react";
import { fill, getDictionary, type Locale } from "@/i18n";
import type { SlideId, WrappedData } from "@/types";
import { LoopPlayer, type AudioStatus } from "./audio/loop-player";
import { FANFARE, trackForSlide } from "./audio/tracks";
import { cls } from "./cls";
import "./player/player.css";
import {
  HOLD_MS,
  initialPlayerState,
  isRunning,
  playerReducer,
  tapAction,
  type PlayerAction,
} from "./player/state";
import { slideVars } from "./palette";
import { SLIDES } from "./registry";
import { playerStrings } from "./strings";

const styles = cls("ra-p-");

export interface StoryPlayerProps {
  data: WrappedData;
  locale: Locale;
  /**
   * Адрес картинки для шеринга, например "/api/card". Плеер сам добавит format и locale.
   * Без него на итоговом слайде нет кнопки «Поделиться».
   */
  cardUrl?: string;
  /** Звук выключен с самого начала (например, по сохранённой настройке). */
  initiallyMuted?: boolean;
  /**
   * Адрес API капсулы времени, например "/api/capsule?ruleset=osu". Слайд капсулы нужен вошедшему
   * игроку (ему есть куда сохранить цели): без адреса (превью, макеты) плеер его пропускает.
   */
  capsuleUrl?: string;
}

export function StoryPlayer({
  data: fullData,
  locale,
  cardUrl,
  initiallyMuted = false,
  capsuleUrl,
}: StoryPlayerProps) {
  const data = capsuleUrl
    ? fullData
    : { ...fullData, slides: fullData.slides.filter((s) => s !== "capsule") };
  const dict = getDictionary(locale);
  const ui = playerStrings(locale);
  const slides = data.slides;
  const [state, rawDispatch] = useReducer(playerReducer, slides.length, initialPlayerState);
  const reducedMotion = useMedia(REDUCED);
  const ribbon = useMedia(RIBBON);
  // Куда листали в последний раз: превью соседей въезжают с этой стороны.
  const [seen, setSeen] = useState({ index: state.index, dir: 1 });
  if (seen.index !== state.index)
    setSeen({ index: state.index, dir: state.index > seen.index ? 1 : -1 });
  const dir = seen.dir;
  // При prefers-reduced-motion автопрокрутка стоит на паузе (design/STYLE.md).
  const dispatch = (a: PlayerAction) =>
    rawDispatch(a.type === "start" ? { ...a, autoplay: !reducedMotion } : a);
  const [muted, setMuted] = useState(initiallyMuted);
  const [audioStatus, setAudioStatus] = useState<AudioStatus>("idle");
  const audio = useRef<LoopPlayer | null>(null);
  const press = useRef<{ t: number; timer: ReturnType<typeof setTimeout> } | null>(null);
  const root = useRef<HTMLDivElement>(null);

  const slideId = slides[Math.min(state.index, slides.length - 1)] ?? "intro";
  const def = SLIDES[slideId];
  const running = isRunning(state);
  const musicOn = state.started && !state.paused && !state.hidden;
  const track = trackForSlide(slideId, data);

  // Звук живёт, пока открыт плеер.
  useEffect(() => {
    const player = new LoopPlayer(setAudioStatus);
    audio.current = player;
    return () => {
      player.destroy();
      audio.current = null;
    };
  }, []);

  useEffect(() => audio.current?.setMuted(muted), [muted]);
  // Фанфары ранга входят сразу на полной громкости, остальные треки плавно.
  const fadeIn = track?.previewUrl !== FANFARE.previewUrl;
  useEffect(
    () => audio.current?.setTrack(track?.previewUrl ?? null, fadeIn),
    [track?.previewUrl, fadeIn],
  );
  // Превью двух следующих слайдов грузим заранее: при перелистывании музыка меняется сразу.
  const upcoming = [1, 2]
    .map((d) => slides[state.index + d])
    .filter((id): id is SlideId => !!id)
    .map((id) => trackForSlide(id, data)?.previewUrl)
    .filter((u): u is string => !!u && u !== track?.previewUrl)
    .join(" ");
  useEffect(() => {
    if (upcoming) audio.current?.prefetch(upcoming.split(" "));
  }, [upcoming]);
  useEffect(() => {
    if (musicOn) audio.current?.play();
    else audio.current?.pause();
  }, [musicOn]);

  // Вкладка скрыта: пауза.
  useEffect(() => {
    const onVis = () => rawDispatch({ type: "visibility", hidden: document.hidden });
    document.addEventListener("visibilitychange", onVis);
    return () => document.removeEventListener("visibilitychange", onVis);
  }, []);

  /** Звать внутри обработчика действия пользователя: только так iOS разрешит звук. */
  const unlockAudio = () => {
    if (!state.started) audio.current?.play();
  };

  const toggleMute = () => {
    unlockAudio();
    if (!state.started) dispatch({ type: "start" });
    setMuted((m) => !m);
  };

  const onKey = useEffectEvent((e: KeyboardEvent) => {
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    const target = e.target as HTMLElement | null;
    if (target?.closest("input, textarea, select, [role=dialog]")) return;
    if (e.key === "ArrowRight") {
      unlockAudio();
      dispatch({ type: "next" });
    } else if (e.key === "ArrowLeft") {
      unlockAudio();
      dispatch({ type: "prev" });
    } else if (e.key === " " && !target?.closest("button, a")) {
      e.preventDefault();
      unlockAudio();
      dispatch(state.started ? { type: "togglePause" } : { type: "start" });
    } else if (e.key === "m" || e.key === "M" || e.key === "ь" || e.key === "Ь") {
      toggleMute();
    }
  });

  useEffect(() => {
    const listener = (e: KeyboardEvent) => onKey(e);
    window.addEventListener("keydown", listener);
    return () => window.removeEventListener("keydown", listener);
  }, []);

  const isControl = (e: PointerEvent) =>
    !!(e.target as HTMLElement).closest("button, a, [data-no-tap]");

  const onPointerDown = (e: PointerEvent<HTMLDivElement>) => {
    if (isControl(e) || e.button !== 0) return;
    // Открыта клавиатура (фокус в поле ввода): тап мимо поля только закрывает её, а не листает.
    // Иначе игрок, набирая цели капсулы, случайно уходил со слайда (отзыв тестера 5 дек).
    const active = document.activeElement;
    if (active?.matches("input, textarea, select") && root.current?.contains(active)) return;
    const timer = setTimeout(() => dispatch({ type: "holdStart" }), HOLD_MS);
    press.current = { t: performance.now(), timer };
  };

  const endPress = (e: PointerEvent<HTMLDivElement>, cancelled: boolean) => {
    const p = press.current;
    if (!p) return;
    press.current = null;
    clearTimeout(p.timer);
    dispatch({ type: "holdEnd" });
    if (cancelled) return;
    const rect = root.current?.getBoundingClientRect();
    if (!rect) return;
    const action = tapAction(state, (e.clientX - rect.left) / rect.width, performance.now() - p.t);
    if (!action) return;
    unlockAudio();
    dispatch(action);
  };

  // Фокус был внутри плеера, а слайд сменился (сам по таймеру или стрелкой): кнопка, на которой
  // стоял фокус, исчезла, и браузер бросил фокус на <body>. Возвращаем его в плеер (WCAG 2.4.3).
  const focusInside = useRef(false);
  useEffect(() => {
    const el = root.current;
    if (!el || !focusInside.current) return;
    if (!document.activeElement || document.activeElement === document.body)
      el.focus({ preventScroll: true });
  }, [state.index, state.epoch]);

  const Slide = def.Component;
  const slideProps = {
    data,
    locale,
    dict,
    ui,
    cardUrl,
    capsuleUrl,
    onRestart: () => dispatch({ type: "restart" }),
    onPause: () => dispatch({ type: "pause" }),
  };

  const player = (
    <div
      ref={root}
      tabIndex={-1}
      onFocus={() => (focusInside.current = true)}
      onBlur={(e) => {
        // Ушли кликом или Tab наружу. Если элемент просто удалили, blur не приходит.
        if (!e.currentTarget.contains(e.relatedTarget) && e.target.isConnected)
          focusInside.current = false;
      }}
      role="region"
      aria-roledescription="stories"
      aria-label={fill(ui.region, { year: String(data.year) }, locale)}
      style={slideVars(slideId) as CSSProperties}
      className={`${styles.player} relative isolate flex h-dvh w-full shrink-0 flex-col overflow-hidden bg-[var(--bg)] font-sans text-[var(--ink)] transition-colors duration-300 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-[var(--ink)] sm:aspect-[9/16] sm:h-[min(calc(100dvh-3rem),56rem)] sm:w-auto sm:rounded-[22px] sm:shadow-2xl lg:h-[var(--ra-h,min(calc(100dvh-3rem),56rem))]`}
      onPointerDown={onPointerDown}
      onPointerUp={(e) => endPress(e, false)}
      onPointerCancel={(e) => endPress(e, true)}
      onPointerLeave={(e) => endPress(e, true)}
      onContextMenu={(e) => e.preventDefault()}
    >
      {/* Полоски прогресса */}
      <div
        className="absolute top-[3cqw] right-[26cqw] left-[4cqw] z-20 flex gap-[1.2cqw]"
        aria-hidden
      >
        {slides.map((id, i) => (
          <div
            key={id}
            className="h-[0.8cqw] min-h-[3px] flex-1 overflow-hidden rounded-full bg-[color-mix(in_srgb,var(--ink)_25%,transparent)]"
          >
            {i < state.index || (i === state.index && state.ended) ? (
              <div className="h-full w-full bg-[var(--ink)]" />
            ) : i === state.index && SLIDES[id].manual ? null : i === state.index ? (
              <div
                key={state.epoch}
                className={`${styles.fill} h-full w-full bg-[var(--ink)]`}
                style={{
                  animationDuration: `${SLIDES[id].durationMs}ms`,
                  animationPlayState: running ? "running" : "paused",
                }}
                onAnimationEnd={() => dispatch({ type: "next" })}
              />
            ) : null}
          </div>
        ))}
      </div>

      {/* Кнопки: пауза и звук, всегда сверху */}
      <div className="absolute top-[1.2cqw] right-[3cqw] z-30 flex gap-[1.6cqw]" data-no-tap>
        <IconButton
          label={state.paused || !state.started ? ui.resume : ui.pause}
          onClick={() => {
            unlockAudio();
            dispatch(state.started ? { type: "togglePause" } : { type: "start" });
          }}
        >
          {state.paused || !state.started ? <PlayIcon /> : <PauseIcon />}
        </IconButton>
        <IconButton
          label={audioStatus === "error" ? ui.soundError : muted ? ui.soundOn : ui.soundOff}
          pressed={!muted}
          onClick={toggleMute}
        >
          {muted || audioStatus === "error" ? <MutedIcon /> : <SoundIcon />}
        </IconButton>
      </div>

      {/* Слайд */}
      <div key={`${slideId}-${state.epoch}`} className="relative z-10 flex-1">
        <span className="sr-only" aria-live="polite">
          {fill(
            ui.slideOf,
            { i: state.index + 1, n: slides.length, label: ui.labels[slideId] },
            locale,
          )}
        </span>
        <Slide {...slideProps} />
      </div>

      {/* Подписи внизу: трек и подсказка */}
      <div className="pointer-events-none absolute inset-x-0 bottom-0 z-20 flex items-center justify-between gap-3 px-[7cqw] pb-[3.4cqw] text-[max(12px,3cqw)]">
        <span className="truncate opacity-[var(--soft)]">
          {track && audioStatus !== "error" ? `♪ ${track.artist} – ${track.title}` : ""}
        </span>
        {state.paused && (
          <span className="shrink-0 font-semibold text-[var(--ink)]">{ui.paused}</span>
        )}
      </div>

      {/* Для клавиатуры и экранного диктора: скрыты, пока на них не встанет фокус (WCAG 2.4.7) */}
      <div
        className="pointer-events-none absolute inset-x-0 top-[8cqw] z-40 flex justify-start gap-[2cqw] px-[4cqw]"
        data-no-tap
      >
        {[
          { label: ui.prev, type: "prev" as const },
          { label: ui.next, type: "next" as const },
        ].map((b) => (
          <button
            key={b.type}
            type="button"
            onClick={() => {
              unlockAudio();
              dispatch({ type: b.type });
            }}
            className="sr-only focus-visible:pointer-events-auto focus-visible:not-sr-only focus-visible:rounded-full focus-visible:bg-[var(--ink)] focus-visible:px-[3.2cqw] focus-visible:py-[1.4cqw] focus-visible:text-[max(13px,3.2cqw)] focus-visible:font-extrabold focus-visible:text-[var(--bg)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ink)]"
          >
            {b.label}
          </button>
        ))}
      </div>
    </div>
  );

  if (!ribbon) return player;

  const peek = (offset: -1 | 1) => {
    const i = state.index + offset;
    const id = slides[i];
    if (!id) return <div className={styles.peek} style={{ visibility: "hidden" }} aria-hidden />;
    const Peek = SLIDES[id].Component;
    return (
      <div
        key={`${id}-${state.epoch}`}
        className={`${styles.peek} ${styles.peekIn}`}
        style={{ ...(slideVars(id) as CSSProperties), "--dir": dir } as CSSProperties}
        onClick={() => {
          unlockAudio();
          dispatch({ type: offset < 0 ? "prev" : "next" });
        }}
        title={ui.labels[id]}
      >
        <div inert aria-hidden className="h-full">
          <Peek {...slideProps} capsuleUrl={undefined} />
        </div>
      </div>
    );
  };

  return (
    <div className={styles.stage} style={slideVars(slideId) as CSSProperties}>
      <div className={styles.ribbon}>
        {peek(-1)}
        {player}
        {peek(1)}
      </div>
      <div className={styles.dots} aria-hidden>
        {slides.map((id, i) => (
          <button
            key={id}
            type="button"
            tabIndex={-1}
            className={i === state.index ? styles.dotOn : styles.dot}
            onClick={() => {
              unlockAudio();
              dispatch({ type: "goto", index: i });
            }}
          />
        ))}
      </div>
    </div>
  );
}

function IconButton({
  label,
  onClick,
  children,
  pressed,
}: {
  label: string;
  onClick: () => void;
  children: ReactNode;
  pressed?: boolean;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      aria-pressed={pressed}
      onClick={onClick}
      className="grid size-[max(10cqw,36px)] place-items-center rounded-full bg-[color-mix(in_srgb,var(--ink)_14%,transparent)] text-[var(--ink)] transition-[background-color,scale] duration-150 ease-out hover:bg-[color-mix(in_srgb,var(--ink)_24%,transparent)] focus-visible:outline-2 focus-visible:outline-[var(--ink)] active:scale-[0.98]"
    >
      {children}
    </button>
  );
}

const svg = {
  width: 20,
  height: 20,
  viewBox: "0 0 24 24",
  fill: "currentColor",
  "aria-hidden": true,
} as const;

function PlayIcon() {
  return (
    <svg {...svg}>
      <path d="M8 5v14l11-7z" />
    </svg>
  );
}
function PauseIcon() {
  return (
    <svg {...svg}>
      <path d="M7 5h4v14H7zM13 5h4v14h-4z" />
    </svg>
  );
}
function SoundIcon() {
  return (
    <svg {...svg}>
      <path d="M4 9v6h4l5 4V5L8 9zM16 8.5a4.5 4.5 0 0 1 0 7v-7zM16 4.3a8.5 8.5 0 0 1 0 15.4v-2.1a6.5 6.5 0 0 0 0-11.2z" />
    </svg>
  );
}
function MutedIcon() {
  return (
    <svg {...svg}>
      <path d="M4 9v6h4l5 4V5L8 9zM16.3 9.7l1.4-1.4L20 10.6l2.3-2.3 1.4 1.4-2.3 2.3 2.3 2.3-1.4 1.4-2.3-2.3-2.3 2.3-1.4-1.4 2.3-2.3z" />
    </svg>
  );
}

const REDUCED = "(prefers-reduced-motion: reduce)";
/** «Лента» только на широких экранах; на телефонах и планшетах плеер как был. */
const RIBBON = "(min-width: 1024px)";

/** matchMedia с подпиской на изменения; на сервере false. */
function useMedia(query: string): boolean {
  return useSyncExternalStore(
    (cb) => {
      const mq = window.matchMedia(query);
      mq.addEventListener("change", cb);
      return () => mq.removeEventListener("change", cb);
    },
    () => window.matchMedia(query).matches,
    () => false,
  );
}
