/**
 * Состояние плеера сторис: чистая логика без React, чтобы её можно было тестировать.
 * Время слайда считает CSS-анимация полоски прогресса; когда она кончается,
 * плеер шлёт `next`. Здесь только переходы между состояниями.
 */

export interface PlayerState {
  /** Номер текущего слайда в `slides`. */
  index: number;
  /** Сколько слайдов всего. */
  count: number;
  /** Первый тап сделан: до него стоим на интро и ждём (браузер не даст звук без тапа). */
  started: boolean;
  /** Пауза кнопкой или пробелом. */
  paused: boolean;
  /** Палец (или кнопка мыши) зажат на экране: временная пауза. */
  holding: boolean;
  /** Вкладка скрыта: временная пауза. */
  hidden: boolean;
  /** Последний слайд досмотрен до конца. */
  ended: boolean;
  /**
   * Сколько раз слайд начинался заново. Меняется при каждом переходе, в том числе
   * «назад» на первом слайде, чтобы полоска прогресса перезапустилась.
   */
  epoch: number;
}

export type PlayerAction =
  /** autoplay: false — стартуем на паузе (prefers-reduced-motion). */
  | { type: "start"; autoplay?: boolean }
  | { type: "next" }
  | { type: "prev" }
  | { type: "goto"; index: number }
  | { type: "togglePause" }
  /** Пауза без переключения: игрок открыл пояснение и читает. */
  | { type: "pause" }
  | { type: "holdStart" }
  | { type: "holdEnd" }
  | { type: "visibility"; hidden: boolean }
  | { type: "restart" };

export function initialPlayerState(count: number): PlayerState {
  return {
    index: 0,
    count: Math.max(count, 1),
    started: false,
    paused: false,
    holding: false,
    hidden: false,
    ended: false,
    epoch: 0,
  };
}

/** Идёт ли сейчас время слайда. */
export function isRunning(s: PlayerState): boolean {
  return s.started && !s.paused && !s.holding && !s.hidden && !s.ended;
}

function show(s: PlayerState, index: number): PlayerState {
  // Итог — последний слайд, у него нет таймера: полоска сразу полная. Иначе после её
  // окончания кажется, что тот же итог показали ещё раз.
  return { ...s, index, started: true, ended: index >= s.count - 1, epoch: s.epoch + 1 };
}

export function playerReducer(s: PlayerState, a: PlayerAction): PlayerState {
  switch (a.type) {
    case "start":
      return s.started ? s : { ...s, started: true, paused: a.autoplay === false };
    case "next":
      // На последнем слайде дальше некуда: останавливаемся на нём.
      if (s.index >= s.count - 1) return s.ended ? s : { ...s, started: true, ended: true };
      return show(s, s.index + 1);
    case "prev":
      return show(s, Math.max(s.index - 1, 0));
    case "goto":
      return show(s, Math.min(Math.max(Math.trunc(a.index), 0), s.count - 1));
    case "togglePause":
      return { ...s, paused: !s.paused };
    case "pause":
      return !s.started || s.paused ? s : { ...s, paused: true };
    case "holdStart":
      return s.holding ? s : { ...s, holding: true };
    case "holdEnd":
      return s.holding ? { ...s, holding: false } : s;
    case "visibility":
      return s.hidden === a.hidden ? s : { ...s, hidden: a.hidden };
    case "restart":
      return { ...show(s, 0), paused: false };
  }
}

/** Доля тапа по ширине, левее которой тап значит «назад». */
export const BACK_ZONE = 0.3;

/** Нажатие дольше этого (мс) считается удержанием, а не тапом. */
export const HOLD_MS = 250;

/** Что делать по отпусканию пальца: x от 0 до 1 по ширине плеера. */
export function tapAction(s: PlayerState, x: number, heldMs: number): PlayerAction | null {
  if (heldMs >= HOLD_MS) return null;
  if (!s.started) return { type: "start" };
  return x < BACK_ZONE ? { type: "prev" } : { type: "next" };
}
