// audio.js - every sound effect is made with the Web Audio API (oscillators + noise), so no sound files are needed.
// Browsers only allow sound after the player clicks or presses a key, so initAudio() is called from main.js on the first one.

let ctx = null, master = null;
let muted = false, volume = 0.7;
try {                                                    // remember the sound settings between visits
  const saved = JSON.parse(localStorage.getItem('jinouraSound'));
  if (saved) { muted = !!saved.muted; volume = typeof saved.volume === 'number' ? saved.volume : 0.7; }
} catch (e) { /* no storage: use the defaults */ }

function save() {
  try { localStorage.setItem('jinouraSound', JSON.stringify({ muted: muted, volume: volume })); } catch (e) { /* ignore */ }
}
function applyVolume() { if (master) master.gain.value = muted ? 0 : volume; }

export function initAudio() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    ctx = new AC();
    master = ctx.createGain();
    master.connect(ctx.destination);
    applyVolume();
  }
  if (ctx.state === 'suspended') ctx.resume();
}

export const isMuted = () => muted;
export const getVolume = () => volume;
export function setVolume(v) { volume = Math.max(0, Math.min(1, v)); applyVolume(); save(); }
export function toggleMute() { muted = !muted; applyVolume(); save(); if (muted) setGlide(false); return muted; }

// ---------- Building blocks ----------
// A short musical note whose pitch can slide from freq to `to`
function tone(o) {
  if (!ctx) return;
  const t = ctx.currentTime + (o.delay || 0);
  const dur = o.dur || 0.15;
  const osc = ctx.createOscillator();
  const g = ctx.createGain();
  osc.type = o.type || 'sine';
  osc.frequency.setValueAtTime(o.freq, t);
  if (o.to) osc.frequency.exponentialRampToValueAtTime(o.to, t + dur);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(o.vol || 0.2, t + 0.01);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  osc.connect(g);
  g.connect(master);
  osc.start(t);
  osc.stop(t + dur + 0.02);
}

let noiseBuffer = null;
function getNoise() {
  if (!noiseBuffer) {
    noiseBuffer = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const data = noiseBuffer.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  }
  return noiseBuffer;
}

// A burst of filtered noise (thuds, steps, crashes)
function noise(o) {
  if (!ctx) return;
  const t = ctx.currentTime + (o.delay || 0);
  const src = ctx.createBufferSource();
  src.buffer = getNoise();
  const f = ctx.createBiquadFilter();
  f.type = o.filter || 'lowpass';
  f.frequency.value = o.freq || 800;
  const g = ctx.createGain();
  g.gain.setValueAtTime(o.vol || 0.2, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + o.dur);
  src.connect(f);
  f.connect(g);
  g.connect(master);
  src.start(t);
  src.stop(t + o.dur + 0.02);
}

// ---------- The sound effects ----------
const sounds = {
  click() { tone({ freq: 700, to: 500, dur: 0.06, type: 'square', vol: 0.07 }); },
  jump() { tone({ freq: 320, to: 640, dur: 0.16, vol: 0.25 }); },
  doubleJump() {
    tone({ freq: 480, to: 1000, dur: 0.2, type: 'triangle', vol: 0.25 });
    tone({ freq: 960, to: 1400, dur: 0.12, delay: 0.05, vol: 0.08 });
  },
  land() { noise({ dur: 0.1, vol: 0.35, freq: 400 }); tone({ freq: 140, to: 60, dur: 0.12, vol: 0.3 }); },
  step() { noise({ dur: 0.04, vol: 0.07, freq: 1400, filter: 'bandpass' }); },
  // each crystal in a row sounds a little higher
  crystal(n) {
    const up = Math.pow(2, Math.min(n || 0, 8) * 2 / 12);
    [880, 1175, 1568].forEach((f, i) => tone({ freq: f * up, dur: 0.18, vol: 0.18, delay: i * 0.06 }));
  },
  stomp() { tone({ freq: 260, to: 70, dur: 0.18, type: 'square', vol: 0.2 }); noise({ dur: 0.1, vol: 0.25, freq: 900 }); },
  hit() { tone({ freq: 180, to: 50, dur: 0.3, type: 'sawtooth', vol: 0.28 }); noise({ dur: 0.2, vol: 0.25, freq: 700 }); },
  fall() { tone({ freq: 700, to: 90, dur: 0.7, vol: 0.22 }); },
  tick() { tone({ freq: 1000, dur: 0.05, type: 'square', vol: 0.09 }); },
  start() { [523, 659, 784].forEach((f, i) => tone({ freq: f, dur: 0.25, type: 'triangle', vol: 0.18, delay: i * 0.09 })); },
  complete() { [523, 659, 784, 1047].forEach((f, i) => tone({ freq: f, dur: 0.3, type: 'triangle', vol: 0.22, delay: i * 0.12 })); },
  win() {
    [523, 659, 784, 1047, 784, 1047, 1319].forEach((f, i) => tone({ freq: f, dur: 0.35, type: 'triangle', vol: 0.22, delay: i * 0.14 }));
    [262, 330, 392].forEach(f => tone({ freq: f, dur: 1.0, vol: 0.15, delay: 0.9 }));
  },
  lose() { [392, 349, 311, 262].forEach((f, i) => tone({ freq: f, dur: 0.35, type: 'sawtooth', vol: 0.15, delay: i * 0.22 })); },
  pause() { tone({ freq: 600, to: 300, dur: 0.12, type: 'triangle', vol: 0.18 }); },
  resume() { tone({ freq: 300, to: 600, dur: 0.12, type: 'triangle', vol: 0.18 }); }
};

export function play(name, arg) {
  if (!ctx || muted || !sounds[name]) return;
  sounds[name](arg);
}

// ---------- Gliding: wind that fades in and out while Space is held in the air ----------
let glide = null;
export function setGlide(on) {
  if (!ctx) return;
  const now = ctx.currentTime;
  if (on && !glide && !muted) {
    const src = ctx.createBufferSource();
    src.buffer = getNoise();
    src.loop = true;
    const f = ctx.createBiquadFilter();
    f.type = 'bandpass';
    f.frequency.value = 900;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0, now);
    g.gain.linearRampToValueAtTime(0.1, now + 0.2);
    src.connect(f);
    f.connect(g);
    g.connect(master);
    src.start();
    glide = { src: src, g: g };
  } else if (!on && glide) {
    glide.g.gain.cancelScheduledValues(now);
    glide.g.gain.setValueAtTime(glide.g.gain.value, now);
    glide.g.gain.linearRampToValueAtTime(0, now + 0.15);
    glide.src.stop(now + 0.2);
    glide = null;
  }
}
export function stopLoops() { setGlide(false); }
