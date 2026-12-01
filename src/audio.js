// Procedural ambient waves + faint night crickets. No audio files needed.
let ctx, master, on = false, built = false, crick, susT = 0;
function build() {
  ctx = new (window.AudioContext || window.webkitAudioContext)();
  master = ctx.createGain(); master.gain.value = 0; master.connect(ctx.destination);
  const len = ctx.sampleRate * 4, buf = ctx.createBuffer(1, len, ctx.sampleRate), d = buf.getChannelData(0);
  let last = 0; for (let i = 0; i < len; i++) { const w = Math.random() * 2 - 1; last = (last + 0.02 * w) / 1.02; d[i] = last * 3.5; }
  const src = ctx.createBufferSource(); src.buffer = buf; src.loop = true;
  const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 650;
  const swell = ctx.createGain(); swell.gain.value = 0.5;
  const lfo = ctx.createOscillator(); lfo.frequency.value = 0.11;
  const lfoG = ctx.createGain(); lfoG.gain.value = 0.35; lfo.connect(lfoG); lfoG.connect(swell.gain);
  src.connect(lp); lp.connect(swell); swell.connect(master); src.start(); lfo.start();
  // a second, airier layer: the hiss of foam washing up the sand, swelling on a slower rhythm than the low wash
  const src2 = ctx.createBufferSource(); src2.buffer = buf; src2.loop = true; src2.playbackRate.value = 0.8;
  const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 1700; bp.Q.value = 0.5;
  const foam = ctx.createGain(); foam.gain.value = 0.07;
  const lfo2 = ctx.createOscillator(); lfo2.frequency.value = 0.075; const lfo2g = ctx.createGain(); lfo2g.gain.value = 0.06; lfo2.connect(lfo2g); lfo2g.connect(foam.gain);
  src2.connect(bp); bp.connect(foam); foam.connect(master); src2.start(); lfo2.start();
  crick = ctx.createGain(); crick.gain.value = 0; crick.connect(master);
  const o = ctx.createOscillator(); o.type = 'square'; o.frequency.value = 4300;
  const tremolo = ctx.createGain(); tremolo.gain.value = 0.02; o.connect(tremolo); tremolo.connect(crick);
  const l2 = ctx.createOscillator(); l2.frequency.value = 18; const l2g = ctx.createGain(); l2g.gain.value = 0.02; l2.connect(l2g); l2g.connect(tremolo.gain);
  o.start(); l2.start(); built = true;
}
export function toggle(force) {
  on = force ?? !on;
  if (on && !built) build();
  if (ctx) {
    const t = ctx.currentTime, g = master.gain; clearTimeout(susT);
    g.cancelScheduledValues(t); g.setValueAtTime(g.value, t);               // start from wherever the volume is right now
    if (on) { ctx.resume().catch(() => {}); g.linearRampToValueAtTime(0.5, t + 2.5); }   // the sea fades in gently
    else { g.linearRampToValueAtTime(0, t + 0.5); susT = setTimeout(() => { if (!on) { master.gain.value = 0; ctx.suspend().catch(() => {}); } }, 700); } // quick fade, then the whole audio engine stops: true silence
  }
  const b = document.getElementById('sound'); b.textContent = on ? 'sound on' : 'sound off'; b.setAttribute('aria-pressed', on);
  return on;
}
// Step the sea aside (d = true) while another soundscape plays, and bring it back (d = false) if sound is still on.
export function duck(d) {
  if (!ctx) return;
  const t = ctx.currentTime, g = master.gain; g.cancelScheduledValues(t); g.setValueAtTime(g.value, t);
  g.linearRampToValueAtTime(d ? 0 : (on ? 0.5 : 0), t + (d ? 1.2 : 2.5));
}
export function setNight(n) { if (crick) crick.gain.setTargetAtTime(n * 0.35, ctx.currentTime, 0.5); }

// Browsers keep audio silent until the visitor interacts with the page. Ask for the waves right away (so they are ready), and the
// moment the first click / tap / key press happens, resume the context: the intro then fades the sea in on its own.
export function arm() {
  toggle(true);
  const go = () => { if (ctx && on) ctx.resume().catch(() => {}); };
  ['pointerdown', 'keydown', 'touchend'].forEach((t) => addEventListener(t, go, { passive: true }));
}
export const isOn = () => on;
