// Procedural ambient waves + faint night crickets. No audio files needed.
let ctx, master, on = false, built = false, crick;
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
  crick = ctx.createGain(); crick.gain.value = 0; crick.connect(master);
  const o = ctx.createOscillator(); o.type = 'square'; o.frequency.value = 4300;
  const tremolo = ctx.createGain(); tremolo.gain.value = 0.02; o.connect(tremolo); tremolo.connect(crick);
  const l2 = ctx.createOscillator(); l2.frequency.value = 18; const l2g = ctx.createGain(); l2g.gain.value = 0.02; l2.connect(l2g); l2g.connect(tremolo.gain);
  o.start(); l2.start(); built = true;
}
export function toggle(force) {
  on = force ?? !on;
  if (on && !built) build();
  if (ctx) { if (on) ctx.resume(); master.gain.setTargetAtTime(on ? 0.55 : 0, ctx.currentTime, 0.4); }
  const b = document.getElementById('sound'); b.textContent = on ? 'sound on' : 'sound off'; b.setAttribute('aria-pressed', on);
  return on;
}
export function setNight(n) { if (crick) crick.gain.setTargetAtTime(n * 0.35, ctx.currentTime, 0.5); }
