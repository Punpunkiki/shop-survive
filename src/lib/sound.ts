export type SoundId = 'tap' | 'scan' | 'buy' | 'message' | 'tick' | 'scam' | 'safe' | 'finish';
export const SOUND_IDS: SoundId[] = ['tap', 'scan', 'buy', 'message', 'tick', 'scam', 'safe', 'finish'];

const VOLUME = 1.2;
let ctx: AudioContext | null = null;
let out: GainNode;
let muted = false;
const files: Partial<Record<SoundId, HTMLAudioElement>> = {};
const listeners = new Set<() => void>();

export const isMuted = () => muted;
export function setMuted(v: boolean) {
  muted = v;
  if (ctx) out.gain.setValueAtTime(v ? 0 : VOLUME, ctx.currentTime);
  if (v) Object.values(files).forEach((a) => a.pause());
  listeners.forEach((l) => l());
}
export const onMuteChange = (l: () => void) => { listeners.add(l); return () => { listeners.delete(l); }; };

export function registerSound(id: SoundId, src: string) { const a = new Audio(src); a.preload = 'auto'; files[id] = a; }

/** เรียกจากการกดของผู้ใช้ เพราะมือถือไม่ยอมให้มีเสียงก่อนแตะจอ */
export function unlockAudio() {
  if (!ctx) {
    if (!('AudioContext' in window)) return;
    ctx = new AudioContext();
    out = ctx.createGain();
    out.gain.value = muted ? 0 : VOLUME;
    out.connect(ctx.destination);
  }
  if (ctx.state === 'suspended') void ctx.resume();
}

interface Note { f: number; to?: number; at?: number; d: number; type?: OscillatorType; v?: number; wah?: boolean }
function note(c: AudioContext, { f, to, at = 0, d, type = 'square', v = 0.2, wah }: Note) {
  const t = c.currentTime + at;
  const osc = c.createOscillator();
  const gain = c.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(f, t);
  if (to) osc.frequency.exponentialRampToValueAtTime(to, t + d);
  gain.gain.setValueAtTime(0.0001, t);
  gain.gain.exponentialRampToValueAtTime(v, t + 0.012);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + d);
  if (wah) {
    const filter = c.createBiquadFilter();
    filter.type = 'lowpass';
    filter.Q.value = 7;
    filter.frequency.setValueAtTime(350, t);
    filter.frequency.linearRampToValueAtTime(1500, t + d * 0.35);
    filter.frequency.linearRampToValueAtTime(300, t + d);
    osc.connect(filter).connect(gain);
  } else osc.connect(gain);
  gain.connect(out);
  osc.start(t);
  osc.stop(t + d + 0.05);
}
function crash(c: AudioContext, d: number) {
  const buf = c.createBuffer(1, c.sampleRate * d, c.sampleRate);
  const ch = buf.getChannelData(0);
  let hold = 0;
  // ลดความละเอียดของ noise ให้ฟังเหมือนสัญญาณดิจิทัลพัง
  for (let i = 0; i < ch.length; i++) { if (i % 18 === 0) hold = Math.random() * 2 - 1; ch[i] = hold * (1 - i / ch.length) * 0.3; }
  const src = c.createBufferSource();
  src.buffer = buf;
  src.connect(out);
  src.start();
}

const SYNTH: Record<SoundId, (c: AudioContext) => void> = {
  tap: (c) => note(c, { f: 620, to: 900, d: 0.06, type: 'triangle', v: 0.3 }),
  scan: (c) => { note(c, { f: 500, to: 1700, d: 0.16, type: 'sine', v: 0.25 }); note(c, { f: 1850, at: 0.17, d: 0.07, v: 0.1 }); },
  buy: (c) => { note(c, { f: 988, d: 0.09, v: 0.14 }); note(c, { f: 1319, at: 0.08, d: 0.35, v: 0.14 }); },
  message: (c) => { note(c, { f: 880, d: 0.12, type: 'sine', v: 0.35 }); note(c, { f: 660, at: 0.13, d: 0.2, type: 'sine', v: 0.35 }); },
  tick: (c) => note(c, { f: 1100, d: 0.04, v: 0.08 }),
  // โดนโกง: สัญญาณพัง แล้วตามด้วยทรอมโบนเศร้า "แว้ แว้ แว้ แว้~"
  scam: (c) => {
    crash(c, 0.3);
    note(c, { f: 1200, to: 70, d: 0.32, type: 'sawtooth', v: 0.18 });
    [294, 277, 262].forEach((f, i) => note(c, { f, to: f * 0.97, at: 0.38 + i * 0.27, d: 0.25, type: 'sawtooth', v: 0.4, wah: true }));
    note(c, { f: 247, to: 196, at: 1.19, d: 0.8, type: 'sawtooth', v: 0.4, wah: true });
  },
  safe: (c) => [523, 659, 784].forEach((f, i) => note(c, { f, at: i * 0.08, d: 0.2, type: 'triangle', v: 0.35 })),
  finish: (c) => [523, 523, 659, 784, 1047].forEach((f, i) => note(c, { f, at: i * 0.11, d: i === 4 ? 0.5 : 0.12, v: 0.13 })),
};

export function play(id: SoundId) {
  if (muted) return;
  const file = files[id];
  if (file) { file.currentTime = 0; void file.play().catch(() => {}); return; }
  if (ctx) SYNTH[id](ctx);
}
