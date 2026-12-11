// Tiny synthesized sounds, no audio files. Silent until the player turns sound on.
export function createAudio() {
  let ctx = null;
  let master = null;
  let on = false;

  function ensure() {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return false;
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = 0.5;
      master.connect(ctx.destination);
    }
    if (ctx.state === 'suspended') ctx.resume();
    return true;
  }

  function tone(freq, dur, type, vol, drop = 0.6) {
    if (!on || !ensure()) return;
    const t = ctx.currentTime;
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(freq, t);
    o.frequency.exponentialRampToValueAtTime(freq * drop, t + dur);
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    o.connect(g);
    g.connect(master);
    o.start(t);
    o.stop(t + dur + 0.02);
  }

  function noise(dur, freq, vol, q = 1) {
    if (!on || !ensure()) return;
    const t = ctx.currentTime;
    const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const f = ctx.createBiquadFilter();
    f.type = 'bandpass';
    f.frequency.value = freq;
    f.Q.value = q;
    const g = ctx.createGain();
    g.gain.value = vol;
    src.connect(f);
    f.connect(g);
    g.connect(master);
    src.start(t);
  }

  return {
    get on() { return on; },
    set(v) { on = v; if (on) ensure(); },
    paddle(power = 0) { tone(620 + power * 260, 0.07, 'triangle', 0.55); noise(0.03, 2600, 0.35, 2); },
    table() { tone(1450, 0.045, 'sine', 0.3, 0.8); },
    net() { noise(0.14, 700, 0.4); },
    sand() { noise(0.2, 320, 0.5, 0.7); },
    point(win) {
      tone(win ? 880 : 330, 0.22, 'sine', 0.22, 0.98);
      if (win) setTimeout(() => tone(1320, 0.28, 'sine', 0.18, 0.98), 90);
    },
    destroy() { if (ctx) ctx.close(); },
  };
}
