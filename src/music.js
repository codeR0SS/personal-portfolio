// Music for the beach: generated live with Web Audio, so there are no audio files to license or download.
// Three stations, one per part of the day. Each is an endless, gently varying loop, not a recording.
//   Sunrise Tide  slow ambient pads and a few soft bells
//   Midday Drift  lo-fi: warm electric-piano chords, a lazy swung beat, a round bass
//   Golden Hour   marimba arpeggios over a warm pad
// Tracks can also be real files: give a track `src` in content.js (see `music`) and it plays through an <audio> element.
// Nothing starts on its own: browsers need a tap first, and the visitor should choose to turn it on.

const mtof = (m) => 440 * Math.pow(2, (m - 69) / 12);
const pick = (a) => a[Math.floor(Math.random() * a.length)];

let ctx, out, verb, current = null, timer = 0, wantOn = false, volume = 0.9, fileEl = null;

function build() {
  ctx = new (window.AudioContext || window.webkitAudioContext)();
  const comp = ctx.createDynamicsCompressor(); comp.threshold.value = -16; comp.ratio.value = 3; comp.attack.value = 0.02; comp.release.value = 0.3;
  const warm = ctx.createBiquadFilter(); warm.type = 'lowpass'; warm.frequency.value = 5200;
  out = ctx.createGain(); out.gain.value = 0;
  out.connect(warm); warm.connect(comp); comp.connect(ctx.destination);
  // a soft, dark room: decaying noise as an impulse response
  const len = Math.floor(ctx.sampleRate * 2.8), ir = ctx.createBuffer(2, len, ctx.sampleRate);
  for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2.6); }
  verb = ctx.createConvolver(); verb.buffer = ir;
  const vg = ctx.createGain(); vg.gain.value = 0.55; verb.connect(vg); vg.connect(out);
}

// ── voices: each plays one sound at time t into the track's bus ──
function env(bus, t, peak, a, hold, r, send = 0.25) {
  const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(peak, t + a); g.gain.setValueAtTime(peak, t + a + hold); g.gain.exponentialRampToValueAtTime(0.0001, t + a + hold + r);
  g.connect(bus.dry); if (send) { const s = ctx.createGain(); s.gain.value = send; g.connect(s); s.connect(verb); }
  return g;
}
function osc(type, f, t, dur, dest, detune = 0) {
  const o = ctx.createOscillator(); o.type = type; o.frequency.value = f; o.detune.value = detune; o.connect(dest); o.start(t); o.stop(t + dur + 0.1); return o;
}
function pad(bus, notes, t, dur) {
  for (const m of notes) {
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 900; lp.Q.value = 0.4;
    const g = env(bus, t, 0.05, dur * 0.3, dur * 0.35, dur * 0.45, 0.5); lp.connect(g);
    osc('sawtooth', mtof(m), t, dur * 1.1, lp, -6); osc('triangle', mtof(m), t, dur * 1.1, lp, 7);
  }
}
function bell(bus, m, t, vol = 0.07) {
  const g = env(bus, t, vol, 0.01, 0.05, 3.2, 0.8);
  osc('sine', mtof(m), t, 3.4, g); const g2 = ctx.createGain(); g2.gain.value = 0.28; g2.connect(g); osc('sine', mtof(m) * 2.76, t, 3.4, g2);
}
function keys(bus, m, t, dur = 1.2, vol = 0.09) {                 // electric piano: a sine, a faint octave, a slow tremolo
  const g = env(bus, t, vol, 0.008, 0.02, dur, 0.35);
  osc('sine', mtof(m), t, dur, g); const g2 = ctx.createGain(); g2.gain.value = 0.22; g2.connect(g); osc('triangle', mtof(m) * 2, t, dur, g2);
}
function marimba(bus, m, t, vol = 0.1) {
  const g = env(bus, t, vol, 0.004, 0.0, 0.7, 0.4);
  osc('sine', mtof(m), t, 0.8, g); const g2 = ctx.createGain(); g2.gain.value = 0.35; g2.connect(g); osc('sine', mtof(m) * 4, t, 0.2, g2);
}
function bass(bus, m, t, dur, vol = 0.2) { const g = env(bus, t, vol, 0.02, dur * 0.4, dur * 0.5, 0.05); osc('sine', mtof(m), t, dur * 1.2, g); }
function noise(dur) { const b = ctx.createBuffer(1, Math.floor(ctx.sampleRate * dur), ctx.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; const s = ctx.createBufferSource(); s.buffer = b; return s; }
function kick(bus, t) { const o = ctx.createOscillator(), g = ctx.createGain(); o.frequency.setValueAtTime(130, t); o.frequency.exponentialRampToValueAtTime(42, t + 0.14); g.gain.setValueAtTime(0.5, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.32); o.connect(g); g.connect(bus.dry); o.start(t); o.stop(t + 0.35); }
function hat(bus, t, vol = 0.05) { const n = noise(0.08), f = ctx.createBiquadFilter(); f.type = 'highpass'; f.frequency.value = 7000; const g = env(bus, t, vol, 0.002, 0, 0.05, 0); n.connect(f); f.connect(g); n.start(t); n.stop(t + 0.1); }
function snare(bus, t) { const n = noise(0.2), f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 1900; f.Q.value = 0.8; const g = env(bus, t, 0.11, 0.002, 0.0, 0.16, 0.3); n.connect(f); f.connect(g); n.start(t); n.stop(t + 0.22); }

// ── stations: `step(bus, s, t, e)` is called for every eighth note (s = counter, t = start time, e = eighth length) ──
const PENTA = (root) => [0, 2, 4, 7, 9].flatMap((i) => [root + i, root + i + 12]);
const STATIONS = {
  sunrise: {
    bpm: 58, chords: [[48, 55, 59, 64], [45, 52, 59, 64], [41, 48, 52, 57, 64], [43, 50, 55, 59, 62]],
    step(bus, s, t, e) {
      const ci = Math.floor(s / 16) % this.chords.length;
      if (s % 16 === 0) pad(bus, this.chords[ci], t, e * 24);
      if (s % 16 === 0) bass(bus, this.chords[ci][0] - 12, t, e * 14, 0.12);
      if (s % 4 === 2 && Math.random() < 0.4) bell(bus, pick(PENTA(72)), t);
    },
  },
  midday: {
    bpm: 76, swing: 0.16, chords: [[53, 57, 60, 64, 67], [52, 55, 59, 62, 67], [50, 53, 57, 60, 64], [48, 52, 55, 59, 62]],
    step(bus, s, t, e) {
      const b = s % 8, ci = Math.floor(s / 16) % this.chords.length, ch = this.chords[ci];
      if (b === 0 || b === 5) kick(bus, t);
      if (b === 4) snare(bus, t);
      hat(bus, t, s % 2 ? 0.05 : 0.028);
      if (b === 0 || b === 6) { ch.slice(1).forEach((m, i) => keys(bus, m, t + i * 0.012, e * 5, 0.06)); }
      if (b === 0 || b === 6) bass(bus, ch[0] - 12, t, e * 3.2, 0.24);
      if (s % 2 === 0 && Math.random() < 0.22) keys(bus, pick(PENTA(65)), t, e * 3, 0.07);
    },
  },
  golden: {
    bpm: 68, chords: [[50, 57, 60, 64, 65], [46, 53, 57, 62, 65], [41, 48, 53, 57, 60], [48, 55, 59, 64, 67]],
    step(bus, s, t, e) {
      const ci = Math.floor(s / 16) % this.chords.length, ch = this.chords[ci];
      if (s % 16 === 0) { pad(bus, ch, t, e * 22); bass(bus, ch[0] - 12, t, e * 12, 0.16); }
      const arp = [1, 2, 3, 4, 3, 2, 3, 1][s % 8];
      marimba(bus, ch[Math.min(arp, ch.length - 1)] + 12, t, s % 4 === 0 ? 0.11 : 0.07);
      if (s % 16 === 8 && Math.random() < 0.6) bell(bus, pick(PENTA(74)), t + e, 0.045);
    },
  },
};

function startStation(key) {
  const st = STATIONS[key], bus = { dry: ctx.createGain() };
  bus.dry.gain.value = 0; bus.dry.connect(out); bus.dry.gain.linearRampToValueAtTime(1, ctx.currentTime + 1.6);
  const run = { st, bus, s: 0, next: ctx.currentTime + 0.12, e: 60 / st.bpm / 2 };
  const tick = () => {
    while (run.next < ctx.currentTime + 0.35) {
      const swing = run.s % 2 ? (st.swing || 0) * run.e : 0;
      st.step(bus, run.s, run.next + swing, run.e); run.s++; run.next += run.e;
    }
  };
  tick(); run.timer = setInterval(tick, 90);
  return run;
}
function stopRun(run) {
  if (!run) return; clearInterval(run.timer);
  const t = ctx.currentTime; run.bus.dry.gain.cancelScheduledValues(t); run.bus.dry.gain.setValueAtTime(run.bus.dry.gain.value, t); run.bus.dry.gain.linearRampToValueAtTime(0, t + 0.9);
  setTimeout(() => { try { run.bus.dry.disconnect(); } catch { /* gone */ } }, 4500);          // let the tails ring out first
}

// ── public controls ──
export function play(track) {
  stopFile(); wantOn = true;
  if (track.src) { playFile(track); return; }
  if (!ctx) build();
  ctx.resume().catch(() => {});
  stopRun(current); current = startStation(track.gen);
  const t = ctx.currentTime; out.gain.cancelScheduledValues(t); out.gain.setValueAtTime(out.gain.value, t); out.gain.linearRampToValueAtTime(0.7 * volume, t + 1.6);
}
export function pause() {
  wantOn = false; stopFile(true);
  if (!ctx) return;
  const t = ctx.currentTime; out.gain.cancelScheduledValues(t); out.gain.setValueAtTime(out.gain.value, t); out.gain.linearRampToValueAtTime(0, t + 0.5);
  setTimeout(() => { if (!wantOn) { stopRun(current); current = null; ctx.suspend().catch(() => {}); } }, 650);   // true silence: the engine stops
}
export function setVolume(v) { volume = v; if (ctx && wantOn && current) out.gain.setTargetAtTime(0.7 * v, ctx.currentTime, 0.1); if (fileEl) fileEl.volume = v; }

function playFile(track) {
  if (ctx && current) { stopRun(current); current = null; }
  if (!fileEl) { fileEl = new Audio(); fileEl.loop = true; fileEl.preload = 'none'; }
  fileEl.src = track.src; fileEl.volume = volume; fileEl.play().catch(() => {});
}
function stopFile(soft) { if (fileEl) { fileEl.pause(); if (!soft) fileEl.removeAttribute('src'); } }

// the tab goes to the background: stop the engine (and resume when it is back, if it was playing)
let hiddenWas = false;
document.addEventListener('visibilitychange', () => {
  if (document.hidden) { hiddenWas = wantOn; if (ctx && wantOn) ctx.suspend().catch(() => {}); if (fileEl) fileEl.pause(); }
  else if (hiddenWas) { hiddenWas = false; if (ctx && current) ctx.resume().catch(() => {}); if (fileEl && fileEl.src) fileEl.play().catch(() => {}); }
});
