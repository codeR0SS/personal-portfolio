import { content as c } from './content.js';

// "A reminder to me and everyone": a slate-grey stone with the message engraved in it, buried under sand. The visitor wipes the sand away
// (mouse drag or finger). The cover is a canvas of drifted sand; wiping erases it with a soft brush, darkens the
// sand wall around the path, and flicks a few grains. Once most of it is clear the rest slides away.

const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const easeOut = (x) => 1 - Math.pow(1 - x, 3);

export function createRemind() {
  const root = document.getElementById('remind'), r = c.reminder;
  root.innerHTML = `
    <div class="rm-base"></div>
    <article class="rm-card" id="rmCard">
      <svg class="rm-veins" viewBox="0 0 400 560" preserveAspectRatio="none" aria-hidden="true"><path d="M-10 120 C70 100 120 150 190 130 S330 90 410 140"/><path d="M40 560 C80 470 60 420 130 380 S210 300 190 230"/><path d="M300 0 C320 60 280 110 330 170 S390 250 360 330"/></svg>
      <i class="rm-sun" aria-hidden="true"></i>
      <p class="rm-msg">${r.message}</p><span class="rm-rule"></span><p class="rm-sign">${r.sign}</p></article>
    <canvas class="rm-cover" id="rmCover"></canvas>
    <canvas class="rm-fx" id="rmFx"></canvas>
    <h2 class="rm-title">${r.label}</h2>
    <p class="rm-hint" id="rmHint"><i></i>${r.hint}</p>
    <button class="rm-bury" id="rmBury" type="button">↺ ${r.bury}</button>`;

  const cover = root.querySelector('#rmCover'), fx = root.querySelector('#rmFx'), hint = root.querySelector('#rmHint');
  const cx = cover.getContext('2d', { willReadFrequently: true }), fxc = fx.getContext('2d');
  const sand = new Image(); sand.src = '/sand.webp';
  let W = 0, H = 0, dpr = 1, drew = false, wiping = false, moved = 0, done = false, live = false, lastP = null, ratioTimer = 0;
  const grains = [];

  // ---- paint the drifted-sand cover ----
  function paintCover() {
    cx.globalCompositeOperation = 'source-over'; cx.filter = 'none'; cx.globalAlpha = 1;
    if (sand.complete && sand.naturalWidth) { // cover-fit the real sand photo, then pale it a little
      const s = Math.max(W / sand.naturalWidth, H / sand.naturalHeight);
      cx.save();
      cx.drawImage(sand, (W - sand.naturalWidth * s) / 2, (H - sand.naturalHeight * s) / 2, sand.naturalWidth * s, sand.naturalHeight * s);
      cx.restore();
    } else { cx.fillStyle = '#d7bd94'; cx.fillRect(0, 0, W, H); }
        let seed = 7; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    const u = Math.max(W, H) / 1000;
    for (let k = 0; k < 15; k++) { // diagonal dunes: dark wall on the lower-left, light crest above
      const x0 = -200 * u + rnd() * W * 1.1, y0 = H * (0.05 + rnd() * 1.0), L = (420 + rnd() * 520) * u, w = (60 + rnd() * 90) * u, rise = L * (0.28 + rnd() * 0.22);
      const path = () => { cx.beginPath(); cx.moveTo(x0, y0); for (let t = 0.1; t <= 1.001; t += 0.1) cx.lineTo(x0 + L * t, y0 - rise * t + Math.sin(t * 6 + k) * 14 * u); };
      cx.lineCap = 'round'; cx.filter = `blur(${(14 * u).toFixed(1)}px)`;
      cx.strokeStyle = 'rgba(70,52,34,.13)'; cx.lineWidth = w * 0.9; cx.save(); cx.translate(-w * 0.35, w * 0.45); path(); cx.stroke(); cx.restore();
      cx.strokeStyle = 'rgba(255,246,232,.17)'; cx.lineWidth = w * 0.7; path(); cx.stroke();
    }
    cx.filter = 'none';
    for (let i = 0; i < Math.min(160000, (W * H) / 9); i++) { // grain
      cx.fillStyle = rnd() < 0.5 ? 'rgba(255,248,236,.12)' : 'rgba(80,60,40,.09)';
      cx.fillRect(rnd() * W, rnd() * H, 1 + rnd() * 1.6, 1 + rnd() * 1.6);
    }
    drew = true;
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
  const R = () => Math.max(34, Math.min(innerWidth, innerHeight) * 0.07) * dpr;
  function stamp(x, y, pr) {
    const rad = R() * (0.8 + pr * 0.5);
    cx.save();
    cx.globalCompositeOperation = 'source-atop'; // darken the sand wall around the path
    let g = cx.createRadialGradient(x, y, rad * 0.7, x, y, rad * 1.45);
    g.addColorStop(0, 'rgba(70,50,30,.16)'); g.addColorStop(1, 'rgba(70,50,30,0)');
    cx.fillStyle = g; cx.beginPath(); cx.arc(x, y, rad * 1.45, 0, 6.2832); cx.fill();
    cx.globalCompositeOperation = 'destination-out'; // clear the sand
    g = cx.createRadialGradient(x, y, rad * 0.25, x, y, rad);
    g.addColorStop(0, 'rgba(0,0,0,1)'); g.addColorStop(0.75, 'rgba(0,0,0,.92)'); g.addColorStop(1, 'rgba(0,0,0,0)');
    cx.fillStyle = g; cx.beginPath(); cx.arc(x, y, rad, 0, 6.2832); cx.fill();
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
  function finish() {
    if (done) return; done = true; root.classList.add('done');
    cover.style.pointerEvents = 'none';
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
    if (!moved) { moved = 1; hint.classList.add('gone'); }
    if (++moved % 10 === 0 && clearRatio() > 0.62) finish();
  }
  cover.addEventListener('pointerdown', (e) => { if (!live || done) return; wiping = true; lastP = null; cover.setPointerCapture(e.pointerId); move(e); });
  cover.addEventListener('pointermove', move);
  const up = () => { wiping = false; lastP = null; };
  cover.addEventListener('pointerup', up); cover.addEventListener('pointercancel', up);
  root.querySelector('#rmBury').addEventListener('click', () => {
    done = false; moved = 0; root.classList.remove('done'); hint.classList.remove('gone'); cover.style.pointerEvents = live ? 'auto' : 'none';
    paintCover();
  });

  let last = -1;
  return {
    busy: () => wiping,
    update(C, D = 0) {
      const key = C + D * 7; if (Math.abs(key - last) < 0.0004) return; last = key;
      live = C > 0.95 && D < 0.02; cover.style.pointerEvents = live && !done ? 'auto' : 'none';
      root.classList.toggle('live', live);
    },
  };
}
