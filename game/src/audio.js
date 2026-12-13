// Dawnline sound: everything is synthesised with WebAudio.
// No audio files, no network. Sounds start after the first
// user gesture, as browsers require.

let ctx = null;
let muted = false;
let ambientNodes = null;

export function ensureAudio() {
  if (ctx) {
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return null;
  ctx = new AC();
  return ctx;
}

export function toggleMute() {
  muted = !muted;
  if (ambientNodes) ambientNodes.gain.gain.value = muted ? 0 : 0.05;
  return muted;
}

export function isMuted() {
  return muted;
}

function tone(freq, dur, type = 'sine', vol = 0.16, slideTo = null, delay = 0) {
  if (!ctx || muted) return;
  const t0 = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(30, slideTo), t0 + dur);
  gain.gain.setValueAtTime(0, t0);
  gain.gain.linearRampToValueAtTime(vol, t0 + 0.012);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(gain).connect(ctx.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.05);
}

function noiseBurst(dur, vol, filterFreq, delay = 0) {
  if (!ctx || muted) return;
  const t0 = ctx.currentTime + delay;
  const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
  const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ctx.createBufferSource();
  src.buffer = buffer;
  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.value = filterFreq;
  const gain = ctx.createGain();
  gain.gain.value = vol;
  src.connect(filter).connect(gain).connect(ctx.destination);
  src.start(t0);
}

export const sfx = {
  cast() { noiseBurst(0.35, 0.12, 1400); tone(520, 0.3, 'sine', 0.05, 180); },
  splash() { noiseBurst(0.22, 0.18, 700); tone(240, 0.18, 'sine', 0.1, 90); },
  nibble() { tone(880, 0.09, 'triangle', 0.12); tone(1174, 0.09, 'triangle', 0.1, null, 0.09); },
  bite() { tone(1318, 0.14, 'triangle', 0.2); tone(1760, 0.2, 'triangle', 0.18, null, 0.1); noiseBurst(0.15, 0.14, 900); },
  hook() { noiseBurst(0.18, 0.2, 500); tone(196, 0.25, 'sawtooth', 0.07, 98); },
  reelTick() { tone(1560 + Math.random() * 300, 0.03, 'square', 0.025); },
  surge() { tone(147, 0.4, 'sawtooth', 0.09, 73); noiseBurst(0.3, 0.1, 400); },
  snap() { noiseBurst(0.12, 0.3, 2600); tone(880, 0.3, 'sine', 0.12, 220, 0.03); },
  escape() { tone(392, 0.35, 'sine', 0.1, 196); noiseBurst(0.25, 0.1, 600, 0.05); },
  catchFish(rarity = 0) {
    const base = [523, 587, 659, 784, 880][Math.min(4, rarity)];
    [0, 4, 7, 12].forEach((semi, i) => {
      tone(base * Math.pow(2, semi / 12), 0.34, 'triangle', 0.16, null, i * 0.09);
    });
    noiseBurst(0.3, 0.12, 800, 0.02);
  },
  coin() { tone(1568, 0.1, 'square', 0.06); tone(2093, 0.22, 'square', 0.06, null, 0.07); },
  buy() { sfx.coin(); tone(1046, 0.2, 'triangle', 0.12, null, 0.14); },
  denied() { tone(220, 0.16, 'square', 0.07); tone(185, 0.22, 'square', 0.07, null, 0.13); },
  click() { tone(740, 0.05, 'triangle', 0.07); },
  dayEnd() { [392, 330, 262].forEach((f, i) => tone(f, 0.5, 'triangle', 0.12, null, i * 0.22)); },
  bird() {
    const f = 2200 + Math.random() * 900;
    tone(f, 0.12, 'sine', 0.035, f * 1.25);
    tone(f * 1.1, 0.1, 'sine', 0.03, f * 0.9, 0.16);
  },
};

// Soft looping water: filtered noise with a slow swell.
export function startAmbient() {
  if (!ctx || ambientNodes) return;
  const len = ctx.sampleRate * 3;
  const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  let last = 0;
  for (let i = 0; i < len; i++) {
    const white = Math.random() * 2 - 1;
    last = last * 0.96 + white * 0.04;
    data[i] = last * 3.2;
  }
  const src = ctx.createBufferSource();
  src.buffer = buffer;
  src.loop = true;
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = 520;
  const gain = ctx.createGain();
  gain.gain.value = muted ? 0 : 0.05;
  const lfo = ctx.createOscillator();
  lfo.frequency.value = 0.14;
  const lfoGain = ctx.createGain();
  lfoGain.gain.value = 0.018;
  lfo.connect(lfoGain).connect(gain.gain);
  src.connect(filter).connect(gain).connect(ctx.destination);
  src.start();
  lfo.start();
  ambientNodes = { gain, src, lfo };
}
