// Shared namespace and helpers
const V = {};

V.rand = (a, b) => a + Math.random() * (b - a);
V.randi = (a, b) => Math.floor(V.rand(a, b + 1));
V.pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
V.clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
V.lerp = (a, b, t) => a + (b - a) * t;
V.dist2 = (ax, ay, bx, by) => {
  const dx = ax - bx, dy = ay - by;
  return dx * dx + dy * dy;
};
V.angleDiff = (a, b) => {
  let d = b - a;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d < -Math.PI) d += Math.PI * 2;
  return d;
};
V.shuffle = (arr) => {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
};
V.weightedPick = (items, weightFn) => {
  let total = 0;
  for (const it of items) total += weightFn(it);
  let r = Math.random() * total;
  for (const it of items) {
    r -= weightFn(it);
    if (r <= 0) return it;
  }
  return items[items.length - 1];
};
V.fmtTime = (s) => {
  s = Math.max(0, Math.ceil(s));
  const m = Math.floor(s / 60);
  const r = s % 60;
  return m + ':' + (r < 10 ? '0' : '') + r;
};
V.store = {
  get(k, d) {
    try {
      const v = localStorage.getItem('valor_' + k);
      return v === null ? d : JSON.parse(v);
    } catch (e) {
      return d;
    }
  },
  set(k, v) {
    try { localStorage.setItem('valor_' + k, JSON.stringify(v)); } catch (e) { /* ignore */ }
  },
};

// ---------- Tiny synth sound effects (WebAudio, no assets) ----------
V.audio = { ctx: null, muted: V.store.get('muted', false), last: {} };

V.initAudio = () => {
  if (V.audio.ctx) {
    if (V.audio.ctx.state === 'suspended') V.audio.ctx.resume();
    return;
  }
  try {
    V.audio.ctx = new (window.AudioContext || window.webkitAudioContext)();
    V.audio.master = V.audio.ctx.createGain();
    V.audio.master.gain.value = 0.6;
    V.audio.master.connect(V.audio.ctx.destination);
  } catch (e) {
    V.audio.ctx = null;
  }
};

V.tone = (freq, dur, type = 'square', vol = 0.05, slide = 0, delay = 0) => {
  const a = V.audio;
  if (!a.ctx || a.muted) return;
  const t = a.ctx.currentTime + delay;
  const o = a.ctx.createOscillator();
  const g = a.ctx.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, t);
  if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(20, freq + slide), t + dur);
  g.gain.setValueAtTime(vol, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g);
  g.connect(a.master);
  o.start(t);
  o.stop(t + dur + 0.02);
};

V.noise = (dur, vol = 0.08, freq = 1200) => {
  const a = V.audio;
  if (!a.ctx || a.muted) return;
  const len = Math.floor(a.ctx.sampleRate * dur);
  const buf = a.ctx.createBuffer(1, len, a.ctx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = a.ctx.createBufferSource();
  src.buffer = buf;
  const f = a.ctx.createBiquadFilter();
  f.type = 'bandpass';
  f.frequency.value = freq;
  const g = a.ctx.createGain();
  g.gain.value = vol;
  src.connect(f);
  f.connect(g);
  g.connect(a.master);
  src.start();
};

// Rate-limit a sound so hordes don't blow out the speakers
V.throttle = (name, gap) => {
  const now = performance.now();
  if (V.audio.last[name] && now - V.audio.last[name] < gap) return false;
  V.audio.last[name] = now;
  return true;
};

V.sfx = {
  swing() { if (V.throttle('swing', 50)) V.noise(0.07, 0.05, 2200); },
  shoot() { if (V.throttle('shoot', 45)) V.tone(520, 0.06, 'triangle', 0.035, 200); },
  hit() { if (V.throttle('hit', 35)) V.tone(180, 0.05, 'square', 0.03, -80); },
  kill() { if (V.throttle('kill', 40)) V.tone(320, 0.08, 'square', 0.03, -220); },
  boom() { if (V.throttle('boom', 60)) V.noise(0.3, 0.12, 300); },
  hurt() { V.tone(140, 0.2, 'sawtooth', 0.07, -90); },
  dash() { V.noise(0.12, 0.05, 900); },
  swap() { V.tone(660, 0.06, 'triangle', 0.04); V.tone(880, 0.08, 'triangle', 0.04, 0, 0.06); },
  throw() { V.noise(0.15, 0.07, 1500); V.tone(300, 0.15, 'triangle', 0.04, 300); },
  relic() { [523, 659, 784, 1046].forEach((f, i) => V.tone(f, 0.15, 'triangle', 0.05, 0, i * 0.07)); },
  statue() { V.noise(0.35, 0.12, 600); V.tone(200, 0.3, 'triangle', 0.05, -100); },
  heal() { V.tone(700, 0.1, 'sine', 0.05, 300); },
  warn() { V.tone(220, 0.25, 'sawtooth', 0.05); V.tone(220, 0.25, 'sawtooth', 0.05, 0, 0.3); },
  win() { [392, 523, 659, 784, 1046].forEach((f, i) => V.tone(f, 0.25, 'triangle', 0.06, 0, i * 0.12)); },
  rumble() { V.noise(0.6, 0.08, 120); V.tone(60, 0.6, 'sawtooth', 0.03, -20); },
  collapse() { if (V.throttle('collapse', 200)) { V.noise(0.8, 0.14, 180); V.tone(90, 0.7, 'triangle', 0.06, -60); } },
  rise() { if (V.throttle('rise', 200)) { V.tone(110, 0.7, 'triangle', 0.05, 220); V.noise(0.5, 0.05, 400); } },
  fall() { V.tone(600, 0.6, 'sine', 0.05, -520); },
  pickup() { V.tone(523, 0.08, 'triangle', 0.05); V.tone(784, 0.1, 'triangle', 0.05, 0, 0.06); V.tone(1046, 0.14, 'triangle', 0.04, 0, 0.12); },
  shatter() { V.noise(0.25, 0.08, 3200); V.tone(1400, 0.2, 'triangle', 0.03, -900); },
  block() { if (V.throttle('block', 80)) V.tone(900, 0.06, 'square', 0.03, -300); },
  lose() { [392, 330, 262, 196].forEach((f, i) => V.tone(f, 0.3, 'triangle', 0.06, 0, i * 0.18)); },
};
