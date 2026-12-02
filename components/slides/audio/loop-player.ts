/**
 * Фоновая музыка сторис: превью карт osu! (~10 с) по кругу с плавным переходом.
 *
 * - Только для браузера. Играет превью напрямую с b.ppy.sh, себе не копируем.
 * - Два <audio> по очереди: пока один затихает в конце круга, второй начинает
 *   сначала. Оба «разблокируются» первым тапом, иначе iOS не даст запустить второй.
 * - b.ppy.sh отдаёт Ogg Vorbis (несмотря на .mp3) и без CORS, поэтому Web Audio не
 *   подходит. Старые Safari Ogg не играют: тогда статус `error`, слайды идут без звука.
 * - На iOS громкость <audio> менять нельзя, там переход будет резким, но цикл работает.
 */

import { CROSSFADE_S, fadeGain, shouldStartLoopFade } from "./tracks";

/**
 * idle: ещё не запускали; error: текущий трек не загрузился (нет файла или браузер
 * не умеет Ogg). При смене трека статус сбрасывается: следующий может заиграть.
 */
export type AudioStatus = "idle" | "playing" | "paused" | "error";

const MASTER_VOLUME = 0.7;

interface Voice {
  /** Что играет сейчас: свой элемент или заранее загруженный из prefetch. */
  el: HTMLAudioElement;
  /** Свой элемент, «разблокированный» первым тапом (на iOS играть можно только им). */
  base: HTMLAudioElement;
  url: string | null;
  direction: "in" | "out" | "steady";
  fadeStart: number; // performance.now() в мс
  /**
   * Новый трек ещё грузится: громкость не трогаем, а старый (`replaces`) играет как играл.
   * Переход начинается, когда новый реально зазвучал, иначе между треками была бы тишина.
   */
  waiting: boolean;
  replaces: Voice | null;
}

/** Дольше ждать загрузки нового трека не будем: старый всё равно уходит. */
const MAX_WAIT_MS = 2500;
/** Сколько превью держим заранее загруженными. */
const PREFETCH_MAX = 3;

export class LoopPlayer {
  private voices: Voice[];
  private current: Voice | null = null;
  private url: string | null = null;
  private fadeIn = true;
  private playing = false;
  private muted = false;
  private unlocked = false;
  private raf = 0;
  private status: AudioStatus = "idle";
  private prefetched = new Map<string, HTMLAudioElement>();

  constructor(private onStatus: (s: AudioStatus) => void = () => {}) {
    this.voices = [0, 1].map(() => {
      const el = this.watchErrors(new Audio());
      el.preload = "auto";
      const v: Voice = {
        el,
        base: el,
        url: null,
        direction: "steady",
        fadeStart: 0,
        waiting: false,
        replaces: null,
      };
      return v;
    });
  }

  /**
   * Трек для текущего слайда. Смена трека идёт с плавным переходом. `fadeIn: false`:
   * новый трек сразу на полной громкости (фанфары должны ударить, а не нарастать),
   * старый всё равно плавно уходит.
   */
  setTrack(url: string | null, fadeIn = true): void {
    if (url === this.url) return;
    this.url = url;
    this.fadeIn = fadeIn;
    if (this.status === "error") this.setStatus(this.playing ? "playing" : "idle");
    if (!this.playing) {
      // Начнём с нового трека при следующем play().
      if (this.current) this.stopVoice(this.current);
      this.current = null;
      return;
    }
    const old = this.current;
    this.current = url ? this.startVoice(url, old) : null;
    if (old && !this.current) this.fadeOut(old);
    this.loop();
  }

  /**
   * Заранее грузим превью следующих слайдов, чтобы при перелистывании музыка менялась
   * сразу. Браузер кладёт их в кэш, воспроизводят потом наши два элемента.
   */
  prefetch(urls: string[]): void {
    for (const url of urls) {
      if (this.prefetched.has(url)) continue;
      const el = this.watchErrors(new Audio());
      el.preload = "auto";
      el.src = url;
      this.prefetched.set(url, el);
    }
    while (this.prefetched.size > PREFETCH_MAX) {
      const [first, el] = this.prefetched.entries().next().value!;
      el.removeAttribute("src");
      this.prefetched.delete(first);
    }
  }

  /** Запуск. Первый вызов должен быть внутри обработчика тапа или клавиши. */
  play(): void {
    if (!this.unlocked) this.unlock();
    this.playing = true;
    if (this.current) {
      this.playEl(this.current.el);
    } else if (this.url) {
      this.current = this.startVoice(this.url, null);
    }
    if (this.url && this.status !== "error") this.setStatus("playing");
    this.loop();
  }

  pause(): void {
    this.playing = false;
    cancelAnimationFrame(this.raf);
    this.raf = 0;
    for (const v of this.voices) {
      if (v === this.current) {
        v.el.pause();
        v.direction = "steady";
        v.el.volume = this.muted ? 0 : MASTER_VOLUME;
      } else this.stopVoice(v);
      v.waiting = false;
      v.replaces = null;
    }
    if (this.status === "playing") this.setStatus("paused");
  }

  setMuted(muted: boolean): void {
    this.muted = muted;
    for (const v of this.voices) v.el.muted = v.base.muted = muted;
  }

  destroy(): void {
    this.pause();
    for (const v of this.voices) {
      for (const el of new Set([v.el, v.base])) {
        el.pause();
        el.removeAttribute("src");
        el.load();
      }
    }
    for (const el of this.prefetched.values()) el.removeAttribute("src");
    this.prefetched.clear();
  }

  private watchErrors(el: HTMLAudioElement): HTMLAudioElement {
    el.addEventListener("error", () => {
      // Ошибка пустого src (после сброса) не считается.
      const src = el.getAttribute("src");
      if (src && src === this.url) this.setStatus("error");
    });
    return el;
  }

  private setStatus(s: AudioStatus) {
    if (s === this.status) return;
    this.status = s;
    this.onStatus(s);
  }

  /** iOS разрешает play() только тому <audio>, который уже запускали тапом. */
  private unlock() {
    if (!this.url) return;
    this.unlocked = true;
    for (const v of this.voices) {
      if (v.url) continue;
      if (!v.el.getAttribute("src")) v.el.src = this.url;
      v.el.muted = true;
      v.el
        .play()
        .catch(() => {})
        .finally(() => {
          if (!v.url) v.el.pause();
          v.el.muted = this.muted;
        });
    }
  }

  /** Как playEl, но если браузер не дал играть заранее загруженному элементу (iOS), берём свой. */
  private playVoice(v: Voice) {
    if (v.el === v.base) return this.playEl(v.el);
    const el = v.el;
    el.play().catch((e: unknown) => {
      if (v.el !== el || !v.url) return;
      if (e instanceof DOMException && e.name === "NotAllowedError") {
        v.el = v.base;
        v.el.src = v.url;
        v.el.muted = this.muted;
        v.el.volume = v.direction === "in" ? 0 : MASTER_VOLUME;
        this.playEl(v.el);
      } else this.onPlayError(e);
    });
  }

  private playEl(el: HTMLAudioElement) {
    el.play().catch((e: unknown) => this.onPlayError(e));
  }

  private onPlayError(e: unknown) {
    const name = e instanceof DOMException ? e.name : "";
    if (name === "NotSupportedError") this.setStatus("error");
    else if (name === "NotAllowedError") this.setStatus("idle"); // ждём следующий тап
  }

  /** Свободный элемент; если оба заняты, глушим тот, что уже затихает. */
  private freeVoice(): Voice {
    const free =
      this.voices.find((v) => v !== this.current && v.el.paused) ??
      this.voices.find((v) => v !== this.current)!;
    this.stopVoice(free);
    return free;
  }

  /** Новый трек: плавно входит, а `replaces` уходит, как только новый зазвучит. */
  private startVoice(url: string, replaces: Voice | null): Voice {
    const v = this.freeVoice();
    // Этот элемент больше не «старый трек» ни для кого.
    for (const w of this.voices) if (w.replaces === v) w.replaces = null;
    // Старый ещё сам не зазвучал (быстро листают): ему нечего доигрывать.
    if (replaces?.waiting) {
      this.fadeOut(replaces);
      replaces.waiting = false;
      replaces.replaces = null;
      replaces = null;
    }
    v.url = url;
    v.direction = this.fadeIn ? "in" : "steady";
    v.fadeStart = performance.now();
    v.waiting = true;
    v.replaces = replaces;
    // Превью уже загружено заранее: играем этот элемент, тогда трек меняется сразу.
    const pre = this.prefetched.get(url);
    if (v.el !== v.base) v.el.pause();
    if (pre && pre.readyState >= HTMLMediaElement.HAVE_FUTURE_DATA) {
      this.prefetched.delete(url);
      v.el = pre;
    } else {
      v.el = v.base;
      if (v.el.getAttribute("src") !== url) v.el.src = url;
    }
    v.el.currentTime = 0;
    v.el.muted = this.muted;
    v.el.volume = this.fadeIn ? 0 : MASTER_VOLUME;
    this.playVoice(v);
    return v;
  }

  private fadeOut(v: Voice) {
    v.direction = "out";
    v.fadeStart = performance.now();
  }

  private stopVoice(v: Voice) {
    v.el.pause();
    v.direction = "steady";
    v.url = null;
    v.waiting = false;
    v.replaces = null;
  }

  private loop() {
    if (this.raf || !this.playing) return;
    const tick = () => {
      this.raf = 0;
      if (!this.playing) return;
      const now = performance.now();
      for (const v of this.voices) {
        if (v.url && v.waiting) {
          const sounding = !v.el.paused && v.el.currentTime > 0;
          if (!sounding && now - v.fadeStart < MAX_WAIT_MS) continue;
          v.waiting = false;
          v.fadeStart = now;
          if (v.replaces?.url) this.fadeOut(v.replaces);
          v.replaces = null;
        }
        if (!v.url || v.direction === "steady") continue;
        const g = fadeGain((now - v.fadeStart) / 1000, v.direction);
        v.el.volume = MASTER_VOLUME * g;
        if ((now - v.fadeStart) / 1000 >= CROSSFADE_S) {
          if (v.direction === "out") this.stopVoice(v);
          else v.direction = "steady";
        }
      }
      const cur = this.current;
      if (this.status === "error") {
        // Трек не загрузился: не крутим цикл впустую.
      } else if (cur?.url && shouldStartLoopFade(cur.el.currentTime, cur.el.duration)) {
        this.current = this.startVoice(cur.url, cur);
      } else if (cur?.url && cur.el.ended) {
        // Короткий или с неизвестной длиной трек: просто сначала.
        cur.el.currentTime = 0;
        this.playEl(cur.el);
      }
      this.raf = requestAnimationFrame(tick);
    };
    this.raf = requestAnimationFrame(tick);
  }
}
