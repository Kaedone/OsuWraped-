/**
 * Звук сброса комбо для страницы сбоя. Синтезируется в браузере (Web Audio), своих и чужих
 * аудиофайлов нет: проседающий тон, глухой удар и короткий шум. Длится ~0,5 с, тихий.
 * Браузер разрешает звук только после действия пользователя, поэтому playComboBreak
 * возвращает false, если контекст ещё «спит»: тогда звук играем при первом нажатии.
 */
const VOLUME = 0.18;

let ctx: AudioContext | null = null;

function getContext(): AudioContext | null {
  if (typeof window === "undefined") return null;
  const Ctor =
    window.AudioContext ??
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctor) return null;
  ctx ??= new Ctor();
  return ctx;
}

/** Играет звук. false: браузер пока не разрешил (нужно нажатие). */
export function playComboBreak(): boolean {
  const ac = getContext();
  if (!ac) return false;
  if (ac.state === "suspended") {
    void ac.resume().catch(() => undefined);
    if (ac.state === "suspended") return false;
  }
  const t = ac.currentTime;
  const master = ac.createGain();
  master.gain.setValueAtTime(VOLUME, t);
  master.gain.exponentialRampToValueAtTime(0.001, t + 0.55);
  master.connect(ac.destination);

  // Тон падает вниз: «комбо рухнуло».
  const tone = ac.createOscillator();
  tone.type = "triangle";
  tone.frequency.setValueAtTime(420, t);
  tone.frequency.exponentialRampToValueAtTime(70, t + 0.45);
  tone.connect(master);
  tone.start(t);
  tone.stop(t + 0.55);

  // Глухой удар в начале.
  const thud = ac.createOscillator();
  thud.type = "sine";
  thud.frequency.setValueAtTime(110, t);
  thud.frequency.exponentialRampToValueAtTime(45, t + 0.2);
  const thudGain = ac.createGain();
  thudGain.gain.setValueAtTime(1.4, t);
  thudGain.gain.exponentialRampToValueAtTime(0.001, t + 0.22);
  thud.connect(thudGain).connect(master);
  thud.start(t);
  thud.stop(t + 0.25);

  // Короткий шум-«треск» в первые 80 мс.
  const length = Math.floor(ac.sampleRate * 0.08);
  const buffer = ac.createBuffer(1, length, ac.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / length);
  const noise = ac.createBufferSource();
  noise.buffer = buffer;
  const noiseGain = ac.createGain();
  noiseGain.gain.value = 0.5;
  noise.connect(noiseGain).connect(master);
  noise.start(t);
  return true;
}
