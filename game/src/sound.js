// sound.js — tiny procedural WebAudio: plops, dings, reel clicks, a snap.
// No files, no network. Starts on the first user gesture (browser rule).

let ctx = null;
let muted = false;

export function initSound() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
  try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { ctx = null; }
}

export function toggleMute() {
  muted = !muted;
  return muted;
}
export function isMuted() { return muted; }

function tone(freq, dur, type = 'sine', gain = 0.12, slideTo = null, delay = 0) {
  if (!ctx || muted) return;
  const t0 = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const g = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
  g.gain.setValueAtTime(gain, t0);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(g).connect(ctx.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.02);
}

function noise(dur, gain = 0.1, freq = 900, delay = 0) {
  if (!ctx || muted) return;
  const t0 = ctx.currentTime + delay;
  const len = Math.floor(ctx.sampleRate * dur);
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ctx.createBufferSource();
  src.buffer = buf;
  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.value = freq;
  const g = ctx.createGain();
  g.gain.setValueAtTime(gain, t0);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  src.connect(filter).connect(g).connect(ctx.destination);
  src.start(t0);
}

export const sfx = {
  cast() { noise(0.35, 0.06, 1600); tone(520, 0.3, 'sine', 0.03, 980); },
  plop() { tone(340, 0.16, 'sine', 0.14, 90); noise(0.12, 0.05, 700); },
  nibble() { tone(880, 0.07, 'triangle', 0.05); },
  bite() { tone(1240, 0.14, 'triangle', 0.14); tone(1560, 0.18, 'triangle', 0.12, null, 0.09); noise(0.2, 0.08, 1100); },
  hook() { tone(700, 0.12, 'square', 0.05, 1150); },
  reelClick() { noise(0.03, 0.035, 2600); },
  surge() { tone(196, 0.3, 'sawtooth', 0.05, 147); },
  snap() { noise(0.08, 0.16, 3200); tone(1400, 0.25, 'sine', 0.08, 300, 0.03); },
  splash() { noise(0.45, 0.12, 650); noise(0.3, 0.07, 1200, 0.08); },
  catchJingle(rare) {
    const notes = rare ? [784, 988, 1175, 1568, 2093] : [659, 880, 1109];
    notes.forEach((n, i) => tone(n, 0.32, 'triangle', 0.11, null, i * 0.11));
  },
  coin() { tone(1568, 0.09, 'square', 0.045); tone(2093, 0.16, 'square', 0.04, null, 0.07); },
  buy() { tone(880, 0.1, 'triangle', 0.1); tone(1319, 0.18, 'triangle', 0.1, null, 0.09); },
  denied() { tone(220, 0.16, 'square', 0.05, 185); },
};
