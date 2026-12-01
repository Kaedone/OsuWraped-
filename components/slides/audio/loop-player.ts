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
  el: HTMLAudioElement;
  url: string | null;
  direction: "in" | "out" | "steady";
  fadeStart: number; // performance.now() в мс
}

export class LoopPlayer {
  private voices: Voice[];
  private current: Voice | null = null;
  private url: string | null = null;
  private playing = false;
  private muted = false;
  private unlocked = false;
  private raf = 0;
  private status: AudioStatus = "idle";

  constructor(private onStatus: (s: AudioStatus) => void = () => {}) {
    this.voices = [0, 1].map(() => {
      const el = new Audio();
      el.preload = "auto";
      el.addEventListener("error", () => {
        // Ошибка пустого src (после сброса) не считается.
        const src = el.getAttribute("src");
        if (src && src === this.url) this.setStatus("error");
      });
      return { el, url: null, direction: "steady" as const, fadeStart: 0 };
    });
  }

  /** Трек для текущего слайда. Смена трека идёт с плавным переходом. */
  setTrack(url: string | null): void {
    if (url === this.url) return;
    this.url = url;
    if (this.status === "error") this.setStatus(this.playing ? "playing" : "idle");
    if (!this.playing) {
      // Начнём с нового трека при следующем play().
      if (this.current) this.stopVoice(this.current);
      this.current = null;
      return;
    }
    if (this.current) this.fadeOut(this.current);
    this.current = url ? this.startVoice(url, "in") : null;
    this.loop();
  }

  /** Запуск. Первый вызов должен быть внутри обработчика тапа или клавиши. */
  play(): void {
    if (!this.unlocked) this.unlock();
    this.playing = true;
    if (this.current) {
      this.playEl(this.current.el);
    } else if (this.url) {
      this.current = this.startVoice(this.url, "in");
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
    }
    if (this.status === "playing") this.setStatus("paused");
  }

  setMuted(muted: boolean): void {
    this.muted = muted;
    for (const v of this.voices) v.el.muted = muted;
  }

  destroy(): void {
    this.pause();
    for (const v of this.voices) {
      v.el.removeAttribute("src");
      v.el.load();
    }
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

  private playEl(el: HTMLAudioElement) {
    el.play().catch((e: unknown) => {
      const name = e instanceof DOMException ? e.name : "";
      if (name === "NotSupportedError") this.setStatus("error");
      else if (name === "NotAllowedError") this.setStatus("idle"); // ждём следующий тап
    });
  }

  /** Свободный элемент; если оба заняты, глушим тот, что уже затихает. */
  private freeVoice(): Voice {
    const free =
      this.voices.find((v) => v !== this.current && v.el.paused) ??
      this.voices.find((v) => v !== this.current)!;
    this.stopVoice(free);
    return free;
  }

  private startVoice(url: string, direction: "in" | "steady"): Voice {
    const v = this.freeVoice();
    v.url = url;
    v.direction = direction;
    v.fadeStart = performance.now();
    if (v.el.getAttribute("src") !== url) v.el.src = url;
    v.el.currentTime = 0;
    v.el.muted = this.muted;
    v.el.volume = direction === "in" ? 0 : MASTER_VOLUME;
    this.playEl(v.el);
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
  }

  private loop() {
    if (this.raf || !this.playing) return;
    const tick = () => {
      this.raf = 0;
      if (!this.playing) return;
      const now = performance.now();
      for (const v of this.voices) {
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
        this.fadeOut(cur);
        this.current = this.startVoice(cur.url, "in");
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
