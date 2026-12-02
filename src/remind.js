import { content as c, reminders } from './content.js';

// "A reminder to me and everyone": a slate-grey stone with the message engraved in it, buried under sand. The visitor wipes the sand away
// (mouse drag or finger). The cover is a canvas of drifted sand; wiping erases it with a soft brush, darkens the
// sand wall around the path, and flicks a few grains. Once most of it is clear the rest slides away.

const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const easeOut = (x) => 1 - Math.pow(1 - x, 3);

// Which reminder to show: the one after the one shown last visit. If storage is blocked we cannot know, so pick at random.
const LAST_KEY = 'goa-portfolio:reminder-last', SEEN_KEY = 'goa-portfolio:reminder-tapped';
function pickStart(n) {
  if (n < 2) return 0;
  let idx;
  try {
    const raw = localStorage.getItem(LAST_KEY), last = raw === null ? NaN : parseInt(raw, 10);
    idx = Number.isInteger(last) && last >= 0 && last < n ? (last + 1) % n : 0;   // first ever visit (or a stale value): start at the top
    localStorage.setItem(LAST_KEY, String(idx));
  } catch { idx = Math.floor(Math.random() * n); }
  return idx;
}
const esc = (t) => String(t ?? '').replace(/[&<>"]/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]));

export function createRemind() {
  const root = document.getElementById('remind'), r = c.reminder, list = reminders.slice(0, 4);
  const hasNote = list.some((x) => x.note), who = String(r.sign || '').replace(/^[\s—–-]+/, '') || 'Rohit';
  root.innerHTML = `
    <div class="rm-base"></div>
    <article class="rm-card" id="rmCard">
      <svg class="rm-veins" viewBox="0 0 400 560" preserveAspectRatio="none" aria-hidden="true"><path d="M-10 120 C70 100 120 150 190 130 S330 90 410 140"/><path d="M40 560 C80 470 60 420 130 380 S210 300 190 230"/><path d="M300 0 C320 60 280 110 330 170 S390 250 360 330"/></svg>
      <button class="rm-sun" id="rmNext" type="button" aria-label="${esc(r.another)}"></button>
      <p class="rm-msg" aria-hidden="true">${list.map((x, i) => `<span data-i="${i}">${esc(x.text)}</span>`).join('')}</p><span class="rm-rule"></span>
      <p class="rm-sign"><span aria-hidden="true">${esc(r.sign)}</span><span class="rm-sr">${esc(who)}</span></p>
      ${hasNote ? `<p class="rm-note" aria-hidden="true">${list.map((x, i) => `<span data-i="${i}">${esc(x.note)}</span>`).join('')}</p>` : ''}
      <p class="rm-tap" id="rmTap" aria-hidden="true">${esc(r.tapHint)}</p>
      <div class="rm-sr" id="rmLive" aria-live="polite" aria-atomic="true"></div></article>
    <canvas class="rm-cover" id="rmCover"></canvas>
    <canvas class="rm-fx" id="rmFx"></canvas>
    <i class="rm-brush" id="rmBrush" aria-hidden="true"></i>
    <div class="rm-ghost" id="rmGhost" aria-hidden="true"><i class="rm-ring"></i><svg viewBox="0 0 24 24"><path d="M18 11a2 2 0 1 1 4 0v3a8 8 0 0 1-8 8h-2c-2.8 0-4.5-.86-5.99-2.34l-3.6-3.6a2 2 0 0 1 2.83-2.82L7 15V4a2 2 0 1 1 4 0v6"/><path d="M11 10V9a2 2 0 1 1 4 0v1"/><path d="M15 10v0a2 2 0 1 1 3 1"/></svg></div>
    <header class="rm-head">
      <p class="rm-eyebrow rm-pre">${r.eyebrow}</p>
      <h2 class="rm-h rm-pre">${r.headline}</h2>
      <p class="rm-sub rm-pre">${r.sub}</p>
      <h2 class="rm-title rm-post">${r.label}</h2>
    </header>
    <div class="rm-foot rm-pre" id="rmFoot">
      <p class="rm-hint" id="rmHint"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M18 11a2 2 0 1 1 4 0v3a8 8 0 0 1-8 8h-2c-2.8 0-4.5-.86-5.99-2.34l-3.6-3.6a2 2 0 0 1 2.83-2.82L7 15V4a2 2 0 1 1 4 0v6"/><path d="M11 10V9a2 2 0 1 1 4 0v1"/><path d="M15 10v0a2 2 0 1 1 3 1"/></svg><span>${r.hint}</span></p>
      <div class="rm-prog" aria-hidden="true"><i id="rmBar"></i></div>
      <div class="rm-row"><p class="rm-pct"><b id="rmPct">0%</b> ${r.prog}</p><button class="rm-skip" id="rmSkip" type="button">${r.skip}</button></div>
    </div>
    <button class="rm-bury" id="rmBury" type="button">↺ ${r.bury}</button>`;

  const cover = root.querySelector('#rmCover'), fx = root.querySelector('#rmFx');
  const brush = root.querySelector('#rmBrush'), ghost = root.querySelector('#rmGhost'), bar = root.querySelector('#rmBar'), pct = root.querySelector('#rmPct'), cardEl = root.querySelector('#rmCard');
  const cx = cover.getContext('2d', { willReadFrequently: true }), fxc = fx.getContext('2d');
  const sand = new Image(); sand.src = '/sand.webp';
  let W = 0, H = 0, dpr = 1, drew = false, wiping = false, moved = 0, done = false, live = false, lastP = null, ratioTimer = 0;
  const grains = [];
  const orig = document.createElement('canvas'), ox = orig.getContext('2d');       // a copy of the untouched sand, to lay grains back over the windows
  let baseQ = 0, paintedLive = false;
  const brushes = new Map(); let bv = 0;
  const progOf = (q) => clamp((q - baseQ) / Math.max(0.05, 0.62 - baseQ));
  const rng = (seed) => () => ((seed = (seed * 16807) % 2147483647) / 2147483647);

  // ---- paint the drifted-sand cover ----
  function paintCover() {
    if (!W || !H) return;                                                  // loaded into a zero-size window (a background tab): size() repaints later
    cx.globalCompositeOperation = 'source-over'; cx.filter = 'none'; cx.globalAlpha = 1;
    if (sand.complete && sand.naturalWidth) { // cover-fit the real sand photo: exactly what the rest of the site shows
      const s = Math.max(W / sand.naturalWidth, H / sand.naturalHeight);
      cx.save();
      cx.drawImage(sand, (W - sand.naturalWidth * s) / 2, (H - sand.naturalHeight * s) / 2, sand.naturalWidth * s, sand.naturalHeight * s);
      cx.restore();
    } else { cx.fillStyle = '#d7bd94'; cx.fillRect(0, 0, W, H); }
    const u = Math.max(W, H) / 1000;
    orig.width = W; orig.height = H; ox.drawImage(cover, 0, 0);
    drifts(u); buriedHint(u); windows(u);
    baseQ = clearRatio();                                                  // how much is already open, so the progress bar starts at 0
    drew = true;
  }
  // soft diagonal drifts (a light crest, a warm shade below), gentle enough to leave the sand looking like the rest of the site
  function drifts(u) {
    const rnd = rng(7);
    cx.lineCap = 'round'; cx.filter = `blur(${(13 * u).toFixed(1)}px)`;
    for (let k = 0; k < 9; k++) {
      const x0 = -200 * u + rnd() * W * 1.1, y0 = H * (0.1 + rnd() * 0.95), L = (420 + rnd() * 520) * u, w = (50 + rnd() * 80) * u, rise = L * (0.26 + rnd() * 0.2);
      const path = () => { cx.beginPath(); cx.moveTo(x0, y0); for (let t = 0.1; t <= 1.001; t += 0.1) cx.lineTo(x0 + L * t, y0 - rise * t + Math.sin(t * 6 + k) * 12 * u); };
      cx.strokeStyle = 'rgba(112,82,52,.085)'; cx.lineWidth = w * 0.8; cx.save(); cx.translate(-w * 0.3, w * 0.4); path(); cx.stroke(); cx.restore();
      cx.strokeStyle = 'rgba(255,250,240,.17)'; cx.lineWidth = w * 0.6; path(); cx.stroke();
    }
    cx.filter = 'none';
  }
  // Like a label half-dug out of sand: a few rough-edged windows are already open over the engraved lettering, and loose sand lies back
  // across them, so you can see there is writing under there but not read it until you wipe.
  function windows(u) {
    const cr = cover.getBoundingClientRect();
    const rel = (sel) => { const e = root.querySelector(sel); if (!e) return null; const b = e.getBoundingClientRect(); return { x: (b.left - cr.left) * dpr, y: (b.top - cr.top) * dpr, w: b.width * dpr, h: b.height * dpr }; };
    const msg = rel('.rm-msg'), sign = rel('.rm-sign'); if (!msg || msg.w < 20 || msg.h < 20 || !sign) return;
    const sweep = (pts, sc) => { for (let i = 1; i < pts.length; i++) { const [x0, y0] = pts[i - 1], [x1, y1] = pts[i], d = Math.hypot(x1 - x0, y1 - y0), st = Math.max(3, R() * 0.22 * sc); for (let t = 0; t <= d; t += st) stamp(x0 + ((x1 - x0) * t) / (d || 1), y0 + ((y1 - y0) * t) / (d || 1), 0.5, sc); } };
    const lh = msg.h / 4, rnd = rng(31);
    sweep([[msg.x + msg.w * 0.03, msg.y + lh * 1.5], [msg.x + msg.w * 0.4, msg.y + lh * 1.38], [msg.x + msg.w * 0.86, msg.y + lh * 1.6]], 0.46);
    sweep([[sign.x - sign.w * 0.15, sign.y + sign.h * 0.5], [sign.x + sign.w * 1.1, sign.y + sign.h * 0.46]], 0.42);
    const strand = (x0, y0, x1, y1, bow, n, spread) => {                    // loose grains: pieces of the original sand put back, thick at the middle
      for (let i = 0; i < n; i++) {
        const t = rnd(), x = x0 + (x1 - x0) * t, y = y0 + (y1 - y0) * t - Math.sin(t * Math.PI) * bow;
        const g = (rnd() + rnd() + rnd() - 1.5) * spread, a = Math.atan2(y1 - y0, x1 - x0) + Math.PI / 2, s = (1.6 + rnd() * 3.2) * dpr;
        const px = Math.round(x + Math.cos(a) * g), py = Math.round(y + Math.sin(a) * g);
        cx.drawImage(orig, px, py, s, s, px, py, s, s);
      }
    };
    strand(msg.x + msg.w * 0.12, msg.y + lh * 2.05, msg.x + msg.w * 0.55, msg.y + lh * 0.85, 14 * u, 900, 11 * u);
    strand(msg.x + msg.w * 0.5, msg.y + lh * 2.0, msg.x + msg.w * 0.95, msg.y + lh * 1.1, -10 * u, 700, 9 * u);
    strand(sign.x - sign.w * 0.05, sign.y + sign.h * 0.95, sign.x + sign.w * 0.8, sign.y + sign.h * 0.1, 6 * u, 380, 7 * u);
  }
  // The stone is not invisible: the sand mounds over it, with soft light and a warm dip along its edge (no dark shading, no holes), so it
  // reads as something buried under the plain sand.
  function buriedHint(u) {
    const cw = cardEl.offsetWidth * dpr, ch = cardEl.offsetHeight * dpr; if (cw < 20 || ch < 20) return;
    const rr = () => { cx.beginPath(); if (cx.roundRect) cx.roundRect(-cw / 2, -ch / 2, cw, ch, cw * 0.1); else cx.rect(-cw / 2, -ch / 2, cw, ch); };
    cx.save(); cx.translate(W / 2, H / 2); cx.rotate(-0.027); cx.lineJoin = 'round';
    cx.filter = `blur(${(9 * u).toFixed(1)}px)`;
    cx.lineWidth = 22 * u; cx.strokeStyle = 'rgba(112,82,52,.27)'; cx.save(); cx.translate(-9 * u, 12 * u); rr(); cx.stroke(); cx.restore();     // a soft warm dip along the lower-left edge
    cx.lineWidth = 22 * u; cx.strokeStyle = 'rgba(255,250,240,.5)'; cx.save(); cx.translate(8 * u, -10 * u); rr(); cx.stroke(); cx.restore();    // light catching the upper-right edge
    cx.restore(); cx.filter = 'none';
  }
  function size() {
    dpr = Math.min(devicePixelRatio || 1, 1.25);
    const w = innerWidth, h = innerHeight;
    if (w * dpr === W && h * dpr === H) return;
    W = cover.width = fx.width = Math.round(w * dpr); H = cover.height = fx.height = Math.round(h * dpr);
    if (!moved || !drew) { paintCover(); } // a resize before any wiping simply repaints
  }
  sand.onload = () => { if (!moved) paintCover(); };
  addEventListener('resize', size); size();

  // ---- wiping ----
  function R() { return Math.max(34, Math.min(innerWidth, innerHeight) * 0.07) * dpr; }
  // The brush is a grainy disc: a solid core whose edge thins into scattered grains, so wiped sand ends in the rough, granular edge of real sand.
  function brushTex(rad, v) {
    const key = Math.round(rad / 3) * 3 + ':' + v; let t = brushes.get(key); if (t) return t;
    const g = 2, S = Math.ceil((rad * 2.7) / g) * g, n = S / g, c = document.createElement('canvas'); c.width = c.height = n;
    const x2 = c.getContext('2d'), id = x2.createImageData(n, n), rnd = rng(1000 + v * 77 + Math.round(rad)), ph = [rnd() * 6.28, rnd() * 6.28, rnd() * 6.28], rs = rad / g;
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
      const dx = i - n / 2, dy = j - n / 2, an = Math.atan2(dy, dx);
      const d = Math.hypot(dx, dy) / (rs * (1 + 0.09 * Math.sin(3 * an + ph[0]) + 0.06 * Math.sin(5 * an + ph[1]) + 0.04 * Math.sin(8 * an + ph[2])));
      const p = d < 0.74 ? 1 : d > 1.28 ? 0 : 1 - (d - 0.74) / 0.54;
      if (rnd() < p * p) id.data[(j * n + i) * 4 + 3] = 255;
    }
    x2.putImageData(id, 0, 0);
    const big = document.createElement('canvas'); big.width = big.height = S; const bx = big.getContext('2d'); bx.imageSmoothingEnabled = false; bx.drawImage(c, 0, 0, S, S);
    t = { c: big, S }; brushes.set(key, t); return t;
  }
  function stamp(x, y, pr, sc = 1) {
    const rad = R() * (0.8 + pr * 0.5) * sc, t = brushTex(rad, (bv = (bv + 1) % 3));
    cx.save(); cx.globalCompositeOperation = 'destination-out'; // clear the sand
    cx.drawImage(t.c, Math.round(x - t.S / 2), Math.round(y - t.S / 2));
    cx.restore();
  }
  function flick(x, y, dx, dy) { // a few grains kicked up by the hand
    for (let i = 0; i < 7; i++) {
      const a = Math.atan2(dy, dx) + (Math.random() - 0.5) * 2.4, sp = 1.5 + Math.random() * 4.5;
      grains.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 1, life: 1, s: 1 + Math.random() * 2.2 * dpr });
    }
    if (grains.length > 260) grains.splice(0, grains.length - 260);
  }
  function fxLoop() {
    fxc.clearRect(0, 0, W, H);
    for (let i = grains.length - 1; i >= 0; i--) {
      const g = grains[i]; g.x += g.vx; g.y += g.vy; g.vy += 0.16; g.vx *= 0.985; g.life -= 0.03;
      if (g.life <= 0) { grains.splice(i, 1); continue; }
      fxc.fillStyle = `rgba(226,204,170,${g.life})`; fxc.fillRect(g.x, g.y, g.s, g.s);
    }
    if (grains.length || wiping) requestAnimationFrame(fxLoop); else fxRunning = false;
  }
  let fxRunning = false; const kick = () => { if (!fxRunning) { fxRunning = true; requestAnimationFrame(fxLoop); } };

  function clearRatio() { // sample a coarse grid of the cover's alpha, over the card's area only
    const cb = root.querySelector('#rmCard').getBoundingClientRect(), rb = cover.getBoundingClientRect();
    const x0 = Math.max(0, (cb.left - rb.left) * dpr), y0 = Math.max(0, (cb.top - rb.top) * dpr);
    const w = Math.min(W - x0, cb.width * dpr), h = Math.min(H - y0, cb.height * dpr);
    if (w < 8 || h < 8) return 0;
    const img = cx.getImageData(Math.floor(x0), Math.floor(y0), Math.floor(w), Math.floor(h)), iw = img.width, ih = img.height;
    let clear = 0, n = 0;
    for (let j = 0; j < 36; j++) for (let i = 0; i < 20; i++) { const px = Math.floor((i + 0.5) / 20 * iw), py = Math.floor((j + 0.5) / 36 * ih); clear += img.data[(py * iw + px) * 4 + 3] < 40 ? 1 : 0; n++; }
    return clear / n;
  }
  function setProg(p) { p = clamp(p); bar.style.transform = `scaleX(${p.toFixed(3)})`; pct.textContent = Math.round(p * 100) + '%'; }
  function finish() {
    if (done) return; done = true; root.classList.add('done'); brush.classList.remove('on'); stopDemo(); setProg(1);
    cover.style.pointerEvents = 'none'; syncTab();
  }
  function move(e) {
    if (!wiping) return;
    const b = cover.getBoundingClientRect(), x = (e.clientX - b.left) * dpr, y = (e.clientY - b.top) * dpr;
    const pr = e.pressure && e.pressure !== 0.5 ? e.pressure : 0.5;
    if (!lastP) lastP = { x, y };
    const dx = x - lastP.x, dy = y - lastP.y, dist = Math.hypot(dx, dy), step = R() * 0.3;
    for (let t = 0; t <= dist; t += step) stamp(lastP.x + (dx * t) / (dist || 1), lastP.y + (dy * t) / (dist || 1), pr);
    flick(x, y, dx, dy); kick();
    lastP = { x, y };
    if (!moved) { moved = 1; stopDemo(); root.classList.add('wiped'); }
    if (++moved % 6 === 0) { const q = clearRatio(); setProg(progOf(q)); if (q > 0.62) finish(); }
  }
  cover.addEventListener('pointerdown', (e) => { if (!live || done) return; stopDemo(); wiping = true; lastP = null; cover.setPointerCapture(e.pointerId); move(e); });
  cover.addEventListener('pointermove', (e) => {                      // the brush ring shows where (and how wide) the sand will be wiped
    if (live && !done && e.pointerType !== 'touch') {
      brush.style.setProperty('--d', (R() * 2.1 / dpr).toFixed(0) + 'px'); brush.style.transform = `translate(${e.clientX}px,${e.clientY}px)`; brush.classList.add('on');
    }
    move(e);
  });
  cover.addEventListener('pointerleave', () => brush.classList.remove('on'));
  const up = () => { wiping = false; lastP = null; };
  cover.addEventListener('pointerup', up); cover.addEventListener('pointercancel', up);
  root.querySelector('#rmBury').addEventListener('click', () => {
    done = false; moved = 0; root.classList.remove('done', 'wiped'); cover.style.pointerEvents = live ? 'auto' : 'none';
    paintCover(); setProg(0); syncTab(); if (live) scheduleDemo(1400);
  });
  root.querySelector('#rmSkip').addEventListener('click', finish);        // for anyone who would rather not wipe

  // ---- rotating reminders: the next one on each visit, and on a tap / click / Enter / Space ----
  const msgs = [...root.querySelectorAll('.rm-msg span')], notes = [...root.querySelectorAll('.rm-note span')];
  const nextBtn = root.querySelector('#rmNext'), liveReg = root.querySelector('#rmLive');
  let cur = pickStart(list.length), tapped = false;
  try { tapped = sessionStorage.getItem(SEEN_KEY) === '1'; } catch { /* storage blocked: the hint just hides for this page view */ }
  const stackSet = (els, i, prev) => els.forEach((el, k) => { el.classList.toggle('on', k === i); el.classList.toggle('was', k === prev && k !== i); });
  function show(i, prev = -1) {
    cur = i; stackSet(msgs, i, prev); stackSet(notes, i, prev);
    liveReg.textContent = prev < 0 ? '' : list[i].text + (list[i].note ? '. ' + list[i].note : '');       // announced once, only when the visitor changes it
    if (prev >= 0) setTimeout(() => { if (cur !== prev) { msgs[prev]?.classList.remove('was'); notes[prev]?.classList.remove('was'); } }, 460);
  }
  function another() {
    if (list.length < 2) return;
    show((cur + 1) % list.length, cur);
    if (!tapped) { tapped = true; root.classList.add('tapped'); try { sessionStorage.setItem(SEEN_KEY, '1'); } catch { /* storage blocked */ } }
  }
  show(cur); root.classList.toggle('tapped', tapped); root.classList.toggle('solo', list.length < 2);
  cardEl.addEventListener('click', (e) => { if (root.classList.contains('done') && root.classList.contains('live')) another(); });   // the button's own click bubbles here, so it is handled once
  // Enter and Space are also the page's "scroll on" keys: on this button they should only change the reminder, not move the page.
  nextBtn.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') e.stopPropagation(); });
  // The control stays out of the tab order while the stone is buried or off screen.
  const syncTab = () => { nextBtn.tabIndex = root.classList.contains('done') && root.classList.contains('live') ? 0 : -1; };
  syncTab();

  // A ghost hand shows the gesture once the section is on screen and nobody has touched it: it drags a brush ring across the top of the stone,
  // really clearing a stripe, then fades. It runs again after a long idle spell (until the visitor has wiped at all).
  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let demoT = 0, demoRaf = 0, demoRuns = 0;
  function stopDemo() { clearTimeout(demoT); cancelAnimationFrame(demoRaf); ghost.classList.remove('on'); demoRaf = 0; }
  function scheduleDemo(ms) { clearTimeout(demoT); demoT = setTimeout(runDemo, ms); }
  function runDemo() {
    if (!live || done || moved || demoRaf || reduceMotion) return;
    const cb = cardEl.getBoundingClientRect(), rb = cover.getBoundingClientRect();
    const P = (u, v) => [cb.left + cb.width * u, cb.top + cb.height * v];
    const path = [P(0.18, 0.3), P(0.5, 0.26), P(0.82, 0.3), P(0.8, 0.4), P(0.5, 0.45), P(0.2, 0.4)];   // an S across the upper part of the stone
    const seg = []; let tot = 0; for (let i = 1; i < path.length; i++) { const d = Math.hypot(path[i][0] - path[i - 1][0], path[i][1] - path[i - 1][1]); seg.push(d); tot += d; }
    const T = 2600, t0 = performance.now(); let lp = null; demoRuns++;
    ghost.style.setProperty('--d', (R() * 2.1 / dpr).toFixed(0) + 'px'); ghost.classList.add('on');
    const tick = (now) => {
      if (!live || done || moved) return stopDemo();
      const k = clamp((now - t0) / T), e = k * k * (3 - 2 * k); let want = e * tot, i = 0;
      while (i < seg.length - 1 && want > seg[i]) { want -= seg[i]; i++; }
      const f = clamp(want / (seg[i] || 1)), x = path[i][0] + (path[i + 1][0] - path[i][0]) * f, y = path[i][1] + (path[i + 1][1] - path[i][1]) * f;
      ghost.style.transform = `translate(${x}px,${y}px)`;
      const X = (x - rb.left) * dpr, Y = (y - rb.top) * dpr;
      if (lp) { const dx = X - lp[0], dy = Y - lp[1], dist = Math.hypot(dx, dy), step = R() * 0.3; for (let t = 0; t <= dist; t += step) stamp(lp[0] + (dx * t) / (dist || 1), lp[1] + (dy * t) / (dist || 1), 0.4); flick(X, Y, dx, dy); kick(); }
      lp = [X, Y];
      if (k < 1) demoRaf = requestAnimationFrame(tick);
      else { setTimeout(() => { ghost.classList.remove('on'); demoRaf = 0; if (demoRuns < 3 && !moved) scheduleDemo(7000); }, 500); setProg(progOf(clearRatio())); }
    };
    demoRaf = requestAnimationFrame(tick);
  }

  let last = -1;
  return {
    busy: () => wiping,
    update(C, D = 0) {
      const key = C + D * 7; if (Math.abs(key - last) < 0.0004) return; last = key;
      const was = live; live = C > 0.95 && D < 0.02; cover.style.pointerEvents = live && !done ? 'auto' : 'none';
      root.classList.toggle('live', live); syncTab();
      if (live && !was && !done && !moved) { if (!paintedLive) { paintedLive = true; paintCover(); setProg(0); } scheduleDemo(1300); } else if (!live && was) { stopDemo(); brush.classList.remove('on'); }
    },
  };
}
