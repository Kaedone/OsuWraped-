import { describe, expect, it } from "vitest";
import {
  initialPlayerState,
  isRunning,
  playerReducer,
  tapAction,
  type PlayerAction,
} from "./state";

const run = (count: number, ...actions: PlayerAction[]) =>
  actions.reduce(playerReducer, playerReducer(initialPlayerState(count), { type: "start" }));

describe("плеер: переходы", () => {
  it("вперёд и назад", () => {
    expect(run(3, { type: "next" }, { type: "next" }).index).toBe(2);
    expect(run(3, { type: "next" }, { type: "prev" }).index).toBe(0);
  });

  it("назад на первом слайде перезапускает его", () => {
    const s = run(3, { type: "prev" });
    expect(s.index).toBe(0);
    expect(s.epoch).toBe(1);
  });

  it("на последнем слайде останавливается, назад снимает конец", () => {
    const end = run(2, { type: "next" }, { type: "next" });
    expect(end.index).toBe(1);
    expect(end.ended).toBe(true);
    expect(isRunning(end)).toBe(false);
    expect(playerReducer(end, { type: "next" })).toBe(end);
    const back = playerReducer(end, { type: "prev" });
    expect(back.ended).toBe(false);
    expect(back.index).toBe(0);
  });

  it("на итоге (последнем слайде) таймера нет: конец сразу, повторно его не показываем", () => {
    const last = run(3, { type: "next" }, { type: "next" });
    expect(last.index).toBe(2);
    expect(last.ended).toBe(true);
    expect(isRunning(last)).toBe(false);
  });

  it("goto зажимается в границы", () => {
    expect(run(4, { type: "goto", index: 99 }).index).toBe(3);
    expect(run(4, { type: "goto", index: -5 }).index).toBe(0);
  });

  it("restart снимает паузу и конец", () => {
    const s = run(
      2,
      { type: "togglePause" },
      { type: "next" },
      { type: "next" },
      {
        type: "restart",
      },
    );
    expect(s).toMatchObject({ index: 0, paused: false, ended: false });
  });

  it("пустой список слайдов не ломает плеер", () => {
    expect(run(0, { type: "next" }).index).toBe(0);
  });
});

describe("плеер: пауза", () => {
  it("кнопка, удержание и скрытая вкладка ставят на паузу независимо", () => {
    expect(isRunning(run(3))).toBe(true);
    expect(isRunning(run(3, { type: "togglePause" }))).toBe(false);
    expect(isRunning(run(3, { type: "holdStart" }))).toBe(false);
    expect(isRunning(run(3, { type: "visibility", hidden: true }))).toBe(false);
    expect(isRunning(run(3, { type: "holdStart" }, { type: "holdEnd" }))).toBe(true);
    expect(
      isRunning(run(3, { type: "togglePause" }, { type: "holdStart" }, { type: "holdEnd" })),
    ).toBe(false);
  });
});

describe("плеер: пауза для пояснения", () => {
  it("ставит на паузу и не снимает уже стоящую", () => {
    expect(isRunning(run(3, { type: "pause" }))).toBe(false);
    expect(run(3, { type: "togglePause" }, { type: "pause" }).paused).toBe(true);
  });
  it("до старта ничего не делает", () => {
    expect(playerReducer(initialPlayerState(3), { type: "pause" }).paused).toBe(false);
  });
});

describe("тап", () => {
  it("левая треть назад, остальное вперёд, удержание ничего", () => {
    const s = run(3);
    expect(tapAction(s, 0.1, 50)).toEqual({ type: "prev" });
    expect(tapAction(s, 0.5, 50)).toEqual({ type: "next" });
    expect(tapAction(s, 0.9, 600)).toBeNull();
  });

  it("до первого тапа плеер стоит, первый тап только запускает", () => {
    const s = initialPlayerState(3);
    expect(isRunning(s)).toBe(false);
    expect(tapAction(s, 0.9, 50)).toEqual({ type: "start" });
    expect(tapAction(s, 0.1, 50)).toEqual({ type: "start" });
    const started = playerReducer(s, { type: "start" });
    expect(started.index).toBe(0);
    expect(isRunning(started)).toBe(true);
  });

  it("без автопрокрутки (reduced motion) стартуем на паузе", () => {
    const s = playerReducer(initialPlayerState(3), { type: "start", autoplay: false });
    expect(s).toMatchObject({ started: true, paused: true });
    expect(isRunning(s)).toBe(false);
  });

  it("стрелка до старта тоже запускает", () => {
    const s = playerReducer(initialPlayerState(3), { type: "next" });
    expect(s).toMatchObject({ index: 1, started: true });
  });
});
