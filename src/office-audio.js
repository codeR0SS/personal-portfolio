// Procedural office ambience for the "Back to work" screen. No audio files: everything is synthesised with Web Audio, like the beach sound in audio.js.
//   day   a lived-in floor: air-conditioning and room tone, two people typing (distinct key clacks, spacebar thunks), mouse clicks, muffled
//         chatter from other cubicles, one-sided phone calls, a distant phone ring, a chair creak, the odd printer run
//   night nearly empty: air-conditioning and the hum of the lights, a lone distant typist every minute or so, a far-off door
// engine() builds the graph on any AudioContext (the offline one too, so levels can be measured); createOfficeSound() wraps it for the page.
const rnd = (a, b) => a + Math.random() * (b - a);
const pick = (a) => a[(Math.random() * a.length) | 0];

export function engine(ctx, dest, mode0 = 'day') {
  const sr = ctx.sampleRate;
  const mk = (sec, fn) => { const n = Math.round(sr * sec), b = ctx.createBuffer(1, n, sr), d = b.getChannelData(0); fn(d, n); return b; };
  const white = mk(3, (d, n) => { for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1; });
  const brown = mk(8, (d, n) => {                                                  // low rumble for the air-conditioning
    let l = 0, pk = 0; for (let i = 0; i < n; i++) { l = (l + 0.02 * (Math.random() * 2 - 1)) / 1.02; d[i] = l; pk = Math.max(pk, Math.abs(l)); }
    for (let i = 0; i < n; i++) d[i] /= pk || 1;
    const f = 400; for (let i = 0; i < f; i++) { const k = i / f; d[i] *= k; d[n - 1 - i] *= k; }   // fade the loop seam
  });
  const ir = (() => {                                                              // a small, soft room: a short tail of decaying noise
    const n = Math.round(sr * 1.3), b = ctx.createBuffer(2, n, sr);
    for (let c = 0; c < 2; c++) { const d = b.getChannelData(c); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 2.6); }
    return b;
  })();

  const g = (v = 0) => { const n = ctx.createGain(); n.gain.value = v; return n; };
  const filt = (type, f, q = 0.7) => { const n = ctx.createBiquadFilter(); n.type = type; n.frequency.value = f; n.Q.value = q; return n; };
  const pan = (p) => { if (ctx.createStereoPanner) { const n = ctx.createStereoPanner(); n.pan.value = p; return n; } return g(1); };
  const loopSrc = (buf, rate = 1) => { const s = ctx.createBufferSource(); s.buffer = buf; s.loop = true; s.playbackRate.value = rate; s.start(0, Math.random() * buf.duration * 0.5); return s; };

  const master = g(1); master.connect(dest);
  const dayBus = g(mode0 === 'day' ? 1 : 0), nightBus = g(mode0 === 'night' ? 1 : 0);
  const verb = ctx.createConvolver(); verb.buffer = ir; const verbOut = g(1); verb.connect(verbOut); verbOut.connect(master);
  for (const [bus, send] of [[dayBus, 0.30], [nightBus, 0.55]]) { bus.connect(master); const s = g(send); bus.connect(s); s.connect(verb); }

  // ── always on: room tone ──
  const room = (bus, level) => { const s = loopSrc(brown), lp = filt('lowpass', 360), o = g(level); s.connect(lp); lp.connect(o); o.connect(bus); return o; };
  const roomD = room(dayBus, 0.085), roomN = room(nightBus, 0.04);
  const breathe = ctx.createOscillator(); breathe.frequency.value = 0.07; const bg = g(0.012); breathe.connect(bg); bg.connect(roomD.gain); bg.connect(roomN.gain); breathe.start(0);
  const air = (bus, level) => { const s = loopSrc(white, 0.9), bp = filt('bandpass', 2600, 0.6), o = g(level); s.connect(bp); bp.connect(o); o.connect(bus); };
  air(dayBus, 0.0045); air(nightBus, 0.003);
  const hum = (bus, lv100, lv200) => {                                             // 50 Hz mains: lights and electronics hum at 100 / 200 Hz
    for (const [f, lv] of [[100, lv100], [200, lv200], [300, lv200 * 0.5]]) { const o = ctx.createOscillator(); o.frequency.value = f; const gg = g(lv); o.connect(gg); gg.connect(bus); o.start(0); }
  };
  hum(dayBus, 0.0012, 0.0006); hum(nightBus, 0.0028, 0.0014);

  // ── building blocks ──
  function key(t, bus, p, pitch, vel, kind) {                                      // one keystroke: a sharp tick plus a soft body, spacebar/enter lower and longer
    const big = kind === 'space', dur = big ? 0.045 : 0.022;
    const s = ctx.createBufferSource(); s.buffer = white;
    const bp = filt('bandpass', (big ? 1100 : rnd(1500, 2400)) * pitch, big ? 0.7 : 0.8), soft = filt('lowpass', big ? 1800 : 2800, 0.5), e = g(0), pn = pan(p);
    e.gain.setValueAtTime(0, t); e.gain.linearRampToValueAtTime(vel * (big ? 0.42 : 0.3), t + 0.004); e.gain.exponentialRampToValueAtTime(0.0008, t + dur + 0.008);
    s.connect(bp); bp.connect(soft); soft.connect(e); e.connect(pn); pn.connect(bus); s.start(t, rnd(0, 2), dur + 0.03);
    const o = ctx.createOscillator(); o.type = 'sine'; const og = g(0);
    o.frequency.setValueAtTime((big ? 140 : 210) * pitch, t); o.frequency.exponentialRampToValueAtTime((big ? 70 : 110) * pitch, t + 0.04);
    og.gain.setValueAtTime(0, t); og.gain.linearRampToValueAtTime(vel * (big ? 0.3 : 0.27), t + 0.004); og.gain.exponentialRampToValueAtTime(0.0008, t + (big ? 0.08 : 0.055));
    o.connect(og); og.connect(pn); o.start(t); o.stop(t + 0.09);
  }
  function click(t, bus, p, vel) {                                                 // a mouse button: a small dry click and its release
    for (const [dt, v] of [[0, 1], [0.085, 0.55]]) {
      const s = ctx.createBufferSource(); s.buffer = white; const hp = filt('bandpass', 3000, 1.2), e = g(0), pn = pan(p);
      e.gain.setValueAtTime(0, t + dt); e.gain.linearRampToValueAtTime(vel * v, t + dt + 0.001); e.gain.exponentialRampToValueAtTime(0.0008, t + dt + 0.012);
      s.connect(hp); hp.connect(e); e.connect(pn); pn.connect(bus); s.start(t + dt, rnd(0, 2), 0.03);
    }
  }
  function typist(bus, p, pitch, vel, gapMin, gapMax, keysMin, keysMax) {
    let next = ctx.currentTime + rnd(0.5, gapMax * 0.6);
    return { run(h) {
      while (next < h) {
        const n = Math.round(rnd(keysMin, keysMax)); let t = next;
        for (let i = 0; i < n; i++) {
          key(t, bus, p, pitch * rnd(0.95, 1.06), vel * rnd(0.6, 1), Math.random() < 0.13 ? 'space' : 'key');
          t += rnd(0.07, 0.19) * (Math.random() < 0.09 ? rnd(2.5, 5) : 1);       // now and then a pause to think
        }
        if (Math.random() < 0.5) key(t + 0.05, bus, p, pitch, vel, 'space');       // a finishing enter
        next = t + rnd(gapMin, gapMax);
      }
    } };
  }
  function voice(bus, p, f0, level, phone, pauseMin, pauseMax) {                   // unintelligible speech: a buzzy source through moving formants, heard from far away
    const osc = ctx.createOscillator(); osc.type = 'sawtooth'; osc.frequency.value = f0; osc.start(0);
    const gate = g(0), sum = g(1), lp = filt('lowpass', phone ? 2900 : 1500), pn = pan(p);
    osc.connect(gate);
    const fs = [[550, 5, 1], [1500, 6, 0.55], [2500, 8, 0.22]].map(([f, q, a]) => { const b = filt('bandpass', f, q), o = g(level * a); gate.connect(b); b.connect(o); o.connect(sum); return b; });
    sum.connect(lp);
    if (phone) { const hp = filt('highpass', 300); lp.connect(hp); hp.connect(pn); } else lp.connect(pn);
    pn.connect(bus);
    let next = ctx.currentTime + rnd(1, pauseMax);
    return { run(h) {
      while (next < h) {
        let t = next; const n = Math.round(rnd(7, 24));
        for (let i = 0; i < n; i++) {
          const w = rnd(0.1, 0.26);
          fs[0].frequency.setTargetAtTime(rnd(350, 800), t, 0.03); fs[1].frequency.setTargetAtTime(rnd(900, 2200), t, 0.03); fs[2].frequency.setTargetAtTime(rnd(2200, 2900), t, 0.03);
          osc.frequency.setTargetAtTime(f0 * rnd(0.85, 1.22), t, 0.05);
          gate.gain.setTargetAtTime(Math.random() < 0.17 ? 0.08 : rnd(0.5, 1), t, 0.02);
          t += w;
          if (i > 3 && Math.random() < 0.09) { gate.gain.setTargetAtTime(0, t, 0.04); t += rnd(0.25, 0.7); }   // a breath between clauses
        }
        gate.gain.setTargetAtTime(0, t, 0.05);
        next = t + rnd(pauseMin, pauseMax);
      }
    } };
  }
  function oneShot(minGap, maxGap, fn) { let next = ctx.currentTime + rnd(minGap * 0.4, maxGap * 0.7); return { run(h) { while (next < h) { fn(next); next += rnd(minGap, maxGap); } } }; }

  const ring = (t, bus) => {                                                       // a desk phone two rooms away: two warbling rings
    const pn = pan(rnd(-0.85, 0.85)), lp = filt('lowpass', 1500, 0.4), rs = g(1.1);   // far away: rounded off, mostly room echo
    for (let r = 0; r < 2; r++) {
      const t0 = t + r * 1.25;
      for (const f of [440, 480]) {
        const o = ctx.createOscillator(); o.type = 'sine'; o.frequency.value = f; const e = g(0), am = g(0.5), lfo = ctx.createOscillator(); lfo.frequency.value = 22;
        lfo.connect(am.gain); o.connect(am); am.connect(e); e.connect(lp);
        e.gain.setValueAtTime(0, t0); e.gain.linearRampToValueAtTime(0.0085, t0 + 0.04); e.gain.setValueAtTime(0.0085, t0 + 0.8); e.gain.linearRampToValueAtTime(0, t0 + 0.88);
        o.start(t0); o.stop(t0 + 0.9); lfo.start(t0); lfo.stop(t0 + 0.9);
      }
    }
    lp.connect(pn); pn.connect(bus); pn.connect(rs); rs.connect(verb);
  };
  const creak = (t, bus) => {
    const s = ctx.createBufferSource(); s.buffer = white; const bp = filt('bandpass', 520, 7), e = g(0), pn = pan(rnd(-0.6, 0.6));
    bp.frequency.setValueAtTime(520, t); bp.frequency.exponentialRampToValueAtTime(1150, t + 0.5);
    e.gain.setValueAtTime(0, t); e.gain.linearRampToValueAtTime(0.03, t + 0.08); e.gain.linearRampToValueAtTime(0, t + 0.55);
    s.connect(bp); bp.connect(e); e.connect(pn); pn.connect(bus); s.start(t, rnd(0, 2), 0.6);
  };
  const printer = (t, bus) => {                                                    // a far printer: a rattling whir for a couple of seconds
    const s = ctx.createBufferSource(); s.buffer = white; const bp = filt('bandpass', 850, 1.4), e = g(0), lfo = ctx.createOscillator(), lg = g(0.5), am = g(0.5), pn = pan(0.75);
    lfo.frequency.value = 14; lfo.connect(lg); lg.connect(am.gain);
    e.gain.setValueAtTime(0, t); e.gain.linearRampToValueAtTime(0.02, t + 0.3); e.gain.setValueAtTime(0.02, t + 2.2); e.gain.linearRampToValueAtTime(0, t + 2.7);
    s.connect(bp); bp.connect(am); am.connect(e); e.connect(pn); pn.connect(bus); s.start(t, rnd(0, 2), 2.9); lfo.start(t); lfo.stop(t + 2.9);
  };
  const door = (t, bus) => {                                                       // a far door closing, felt more than heard
    const o = ctx.createOscillator(); o.type = 'sine'; const e = g(0), pn = pan(rnd(-0.8, 0.8));
    o.frequency.setValueAtTime(95, t); o.frequency.exponentialRampToValueAtTime(48, t + 0.25);
    e.gain.setValueAtTime(0, t); e.gain.linearRampToValueAtTime(0.04, t + 0.01); e.gain.exponentialRampToValueAtTime(0.0008, t + 0.5);
    o.connect(e); e.connect(pn); pn.connect(bus); o.start(t); o.stop(t + 0.6);
    const s = ctx.createBufferSource(); s.buffer = white; const lp = filt('lowpass', 420), e2 = g(0);
    e2.gain.setValueAtTime(0, t); e2.gain.linearRampToValueAtTime(0.05, t + 0.008); e2.gain.exponentialRampToValueAtTime(0.0008, t + 0.18);
    s.connect(lp); lp.connect(e2); e2.connect(pn); s.start(t, rnd(0, 2), 0.25);
  };

  // ── the day's people (lanes are scheduled ahead of the clock) ──
  const lanes = [
    { when: 'day', l: typist(dayBus, -0.35, 1.0, 0.5, 1.5, 6, 10, 38) },
    { when: 'day', l: typist(dayBus, 0.45, 0.82, 0.42, 2, 8, 8, 30) },
    { when: 'day', l: oneShot(6, 18, (t) => click(t, dayBus, rnd(-0.5, 0.5), 0.06)) },
    { when: 'day', l: voice(dayBus, -0.7, 125, 0.034, false, 3, 11) },
    { when: 'day', l: voice(dayBus, 0.65, 205, 0.03, false, 4, 14) },
    { when: 'day', l: voice(dayBus, 0.15, 150, 0.026, false, 6, 18) },
    { when: 'day', l: voice(dayBus, 0.5, 118, 0.046, true, 1.5, 6) },                 // a one-sided phone call: long turns, short listening gaps
    { when: 'day', l: oneShot(55, 120, (t) => ring(t, dayBus)) },
    { when: 'day', l: oneShot(28, 70, (t) => creak(t, dayBus)) },
    { when: 'day', l: oneShot(90, 180, (t) => printer(t, dayBus)) },
    { when: 'night', l: typist(nightBus, -0.6, 0.9, 0.16, 55, 110, 6, 16) },
    { when: 'night', l: oneShot(110, 240, (t) => door(t, nightBus)) },
  ];
  let mode = mode0, switchedAt = -99;
  return {
    schedule(h) { for (const { when, l } of lanes) if (when === mode || ctx.currentTime < switchedAt + 3) l.run(h); },
    setMode(m) {
      if (m === mode) return; mode = m; switchedAt = ctx.currentTime; const t = ctx.currentTime;
      dayBus.gain.setTargetAtTime(m === 'day' ? 1 : 0, t, 0.7); nightBus.gain.setTargetAtTime(m === 'night' ? 1 : 0, t, 0.7);
    },
  };
}

// ── page wrapper: lazily builds the audio graph, fades in/out, suspends the engine when silent or the tab is hidden ──
export function createOfficeSound() {
  let ctx = null, out = null, eng = null, on = false, timer = 0, susT = 0, mode = 'night';
  const ensure = () => {
    if (ctx) return;
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    out = ctx.createGain(); out.gain.value = 0; out.connect(ctx.destination);
    eng = engine(ctx, out, mode);
  };
  const pump = () => { if (eng && ctx.state === 'running') eng.schedule(ctx.currentTime + 6); };
  document.addEventListener('visibilitychange', () => {
    if (!ctx || !on) return;
    if (document.hidden) ctx.suspend().catch(() => {}); else ctx.resume().catch(() => {});
  });
  return {
    isOn: () => on,
    start(m) {
      if (m) mode = m; on = true; ensure(); clearTimeout(susT);
      ctx.resume().catch(() => {}); if (eng) eng.setMode(mode);
      const t = ctx.currentTime; out.gain.cancelScheduledValues(t); out.gain.setValueAtTime(out.gain.value, t); out.gain.linearRampToValueAtTime(0.9, t + 2.5);
      eng.schedule(t + 6); clearInterval(timer); timer = setInterval(pump, 1000);
    },
    stop() {
      on = false; clearInterval(timer); if (!ctx) return;
      const t = ctx.currentTime; out.gain.cancelScheduledValues(t); out.gain.setValueAtTime(out.gain.value, t); out.gain.linearRampToValueAtTime(0, t + 0.7);
      susT = setTimeout(() => { if (!on) ctx.suspend().catch(() => {}); }, 900);       // true silence: the whole engine stops
    },
    setLight(m) { mode = m; if (eng) eng.setMode(m); },
  };
}
