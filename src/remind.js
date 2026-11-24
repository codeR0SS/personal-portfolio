import { content as c } from './content.js';

// "A reminder to me and everyone": a hand-drawn card buried under sand. The visitor wipes the sand away
// (mouse drag or finger). The cover is a canvas of drifted sand; wiping erases it with a soft brush, darkens the
// sand wall around the path, and flicks a few grains. Once most of it is clear the rest slides away.

const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const easeOut = (x) => 1 - Math.pow(1 - x, 3);

const art = `
<svg class="rm-art" viewBox="0 0 400 700" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
  <defs>
    <filter id="crayon" x="-10%" y="-10%" width="120%" height="120%">
      <feTurbulence type="fractalNoise" baseFrequency="0.035 0.8" numOctaves="2" seed="4" result="n"/>
      <feDisplacementMap in="SourceGraphic" in2="n" scale="6" result="d"/>
      <feTurbulence type="fractalNoise" baseFrequency="1.1" numOctaves="1" seed="9" result="g"/>
      <feColorMatrix in="g" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -2.6 1.9" result="m"/>
      <feComposite in="d" in2="m" operator="in"/>
    </filter>
  </defs>
  <g filter="url(#crayon)">
    <path d="M-10 70 C0 38 38 24 66 40 C90 14 140 20 150 52 C176 56 184 86 160 100 C130 112 60 112 18 104 C-6 100 -14 88 -10 70z" fill="#9fcdf0"/>
    <path d="M300 250 C312 226 346 220 366 236 C388 226 412 240 410 262 C412 280 396 290 372 288 C344 296 308 292 300 278z" fill="#a6d1f2" opacity=".95"/>
    <circle cx="326" cy="78" r="38" fill="#f6c73a"/><circle cx="326" cy="78" r="30" fill="none" stroke="#e9ae1c" stroke-width="5"/>
    <g stroke="#f6c73a" stroke-width="9" stroke-linecap="round"><path d="M326 20v-14M326 150v14M268 78h-16M384 78h16M284 36l-10-10M368 120l10 10M284 120l-10 10M368 36l10-10"/></g>
  </g>
  <g fill="none" stroke="#1d1a17" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M168 82q10-14 22 0q10-14 22 0"/><path d="M142 112q8-11 18 0q8-11 18 0"/><path d="M200 116q8-11 18 0q8-11 18 0"/></g>
  <g>
    <path d="M0 520 L120 470 L210 500 L310 455 L400 495 V560 H0z" fill="#aab9a8" opacity=".55"/>
    <path d="M250 505 q18-30 40-14 q22-26 46-4 q26-16 40 10 V540 H250z" fill="#a3b66a" opacity=".8"/>
    <path d="M0 560 H400 V700 H0z" fill="#ecdcb4"/><path d="M0 604 L400 566" stroke="#e8c545" stroke-width="5" opacity=".9"/>
    <g transform="rotate(-6 200 560)">
      <rect x="40" y="478" width="380" height="104" rx="8" fill="#f3b72c"/>
      <rect x="40" y="470" width="380" height="14" rx="6" fill="#fff5dc"/>
      <rect x="40" y="536" width="380" height="8" fill="#d8472c"/>
      <g fill="#46586a"><rect x="64" y="496" width="46" height="34" rx="3"/><rect x="122" y="496" width="46" height="34" rx="3"/><rect x="180" y="496" width="46" height="34" rx="3"/><rect x="262" y="492" width="22" height="46" rx="3"/><rect x="292" y="492" width="22" height="46" rx="3"/><rect x="346" y="496" width="46" height="34" rx="3"/></g>
      <rect x="40" y="582" width="380" height="9" fill="#2b2622"/><text x="370" y="512" font-size="14" fill="#7a4d00" font-family="serif">0721</text>
    </g>
    <g><rect x="22" y="548" width="7" height="112" fill="#4b3a2a"/><rect x="6" y="548" width="58" height="40" rx="4" fill="#3a3028"/><text x="35" y="566" font-size="9" fill="#f1dcae" text-anchor="middle" font-family="serif">Slow shore</text><text x="35" y="580" font-size="9" fill="#f1dcae" text-anchor="middle" font-family="serif">ahead ♥</text></g>
  </g>
</svg>`;

export function createRemind() {
  const root = document.getElementById('remind'), r = c.reminder;
  root.innerHTML = `
    <div class="rm-base"></div>
    <article class="rm-card" id="rmCard">${art}
      <p class="rm-msg">${r.message}</p><p class="rm-sign">${r.sign}</p></article>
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
    cx.fillStyle = 'rgba(246,232,214,.14)'; cx.fillRect(0, 0, W, H);
    let seed = 7; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    const u = Math.max(W, H) / 1000;
    for (let k = 0; k < 15; k++) { // diagonal dunes: dark wall on the lower-left, light crest above
      const x0 = -200 * u + rnd() * W * 1.1, y0 = H * (0.05 + rnd() * 1.0), L = (420 + rnd() * 520) * u, w = (60 + rnd() * 90) * u, rise = L * (0.28 + rnd() * 0.22);
      const path = () => { cx.beginPath(); cx.moveTo(x0, y0); for (let t = 0.1; t <= 1.001; t += 0.1) cx.lineTo(x0 + L * t, y0 - rise * t + Math.sin(t * 6 + k) * 14 * u); };
      cx.lineCap = 'round'; cx.filter = `blur(${(14 * u).toFixed(1)}px)`;
      cx.strokeStyle = 'rgba(58,44,30,.5)'; cx.lineWidth = w * 0.9; cx.save(); cx.translate(-w * 0.35, w * 0.45); path(); cx.stroke(); cx.restore();
      cx.strokeStyle = 'rgba(255,243,226,.26)'; cx.lineWidth = w * 0.7; path(); cx.stroke();
    }
    cx.filter = 'none';
    for (let i = 0; i < Math.min(160000, (W * H) / 9); i++) { // grain
      cx.fillStyle = rnd() < 0.5 ? 'rgba(255,248,236,.22)' : 'rgba(80,60,40,.16)';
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
