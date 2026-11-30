// All sound in EMBER CLASH is synthesized with WebAudio: short bleeps and
// noise bursts, no audio files. The context is created on the first user
// gesture (click or key), so autoplay rules never block it.

let ctx = null;
let master = null;

export function ensureAudio() {
  if (ctx) {
    if (ctx.state === 'suspended') ctx.resume();
    return;
  }
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = 0.16;
    master.connect(ctx.destination);
  } catch {
    ctx = null;
  }
}

function tone(freq, dur, type, slideTo, vol) {
  if (!ctx || !master) return;
  const t0 = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type || 'square';
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t0 + dur);
  gain.gain.setValueAtTime(vol || 1, t0);
  gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
  osc.connect(gain);
  gain.connect(master);
  osc.start(t0);
  osc.stop(t0 + dur + 0.02);
}

function noise(dur, vol, low) {
  if (!ctx || !master) return;
  const t0 = ctx.currentTime;
  const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ctx.createBufferSource();
  src.buffer = buf;
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = low || 2400;
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(vol || 1, t0);
  gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
  src.connect(filter);
  filter.connect(gain);
  gain.connect(master);
  src.start(t0);
}

export const sfx = {
  punch() { noise(0.07, 0.9, 1800); tone(180, 0.07, 'square', 90, 0.7); },
  kick() { noise(0.1, 1, 1200); tone(120, 0.1, 'square', 60, 0.9); },
  block() { tone(320, 0.05, 'triangle', 240, 0.6); },
  special() { tone(220, 0.22, 'sawtooth', 880, 0.7); noise(0.18, 0.7, 3600); },
  jump() { tone(300, 0.12, 'sine', 520, 0.5); },
  hit() { noise(0.06, 0.8, 3000); },
  ko() { tone(440, 0.5, 'sawtooth', 55, 0.9); noise(0.4, 0.8, 900); },
  round() { tone(660, 0.09, 'square', 660, 0.7); tone(880, 0.16, 'square', 880, 0.7); },
  win() { [523, 659, 784, 1047].forEach((f, i) => setTimeout(() => tone(f, 0.18, 'square', f, 0.7), i * 110)); },
};
