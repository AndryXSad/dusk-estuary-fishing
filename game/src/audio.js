// Tiny synthesized sounds: no audio files, everything from oscillators.
let ctx = null;
let muted = false;

export function setMuted(value) { muted = value; }
export function isMuted() { return muted; }

function ensure() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (AC) ctx = new AC();
  }
  if (ctx && ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function tone(freq, dur, type, gain, slideTo) {
  if (muted) return;
  const ac = ensure();
  if (!ac) return;
  const osc = ac.createOscillator();
  const amp = ac.createGain();
  const now = ac.currentTime;
  osc.type = type;
  osc.frequency.setValueAtTime(freq, now);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, now + dur);
  amp.gain.setValueAtTime(gain, now);
  amp.gain.exponentialRampToValueAtTime(0.0001, now + dur);
  osc.connect(amp).connect(ac.destination);
  osc.start(now);
  osc.stop(now + dur + 0.02);
}

function noiseBurst(dur, gain, filterFreq) {
  if (muted) return;
  const ac = ensure();
  if (!ac) return;
  const len = Math.floor(ac.sampleRate * dur);
  const buffer = ac.createBuffer(1, len, ac.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ac.createBufferSource();
  src.buffer = buffer;
  const filter = ac.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = filterFreq;
  const amp = ac.createGain();
  amp.gain.value = gain;
  src.connect(filter).connect(amp).connect(ac.destination);
  src.start();
}

export const sfx = {
  cast() { noiseBurst(0.35, 0.12, 1800); },
  splash() { noiseBurst(0.3, 0.2, 900); tone(320, 0.18, 'sine', 0.08, 140); },
  plip() { tone(720, 0.12, 'sine', 0.1, 380); },
  bite() { tone(980, 0.14, 'triangle', 0.16, 1240); setTimeout(() => tone(1240, 0.16, 'triangle', 0.16, 1560), 110); },
  hook() { tone(520, 0.2, 'square', 0.07, 880); noiseBurst(0.2, 0.14, 1200); },
  reelTick() { tone(1500 + Math.random() * 300, 0.03, 'square', 0.025); },
  surge() { tone(196, 0.35, 'sawtooth', 0.06, 147); },
  snap() { noiseBurst(0.15, 0.25, 3000); tone(880, 0.3, 'sine', 0.1, 220); },
  caught(trophy) {
    const notes = trophy ? [523, 659, 784, 1047, 1319] : [523, 659, 784];
    notes.forEach((n, i) => setTimeout(() => tone(n, 0.32, 'triangle', 0.14), i * 120));
  },
  coin() { tone(1320, 0.1, 'square', 0.06); setTimeout(() => tone(1760, 0.22, 'square', 0.06), 80); },
  denied() { tone(220, 0.2, 'square', 0.07, 185); },
};
