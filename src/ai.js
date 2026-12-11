import { content as c, aiNews } from './content.js';

// "AI playground": a beanbag chair on the sand with a newspaper on it. The newspaper is a real DOM sheet with four
// crisp corners, projected onto the photo's perspective with a homography (CSS matrix3d). The chair image never
// contains a printed paper, so nothing else competes with it. Scrolling brings the section in, then a gust flips the
// sheet over: front = AI news, back = experiments (click one → popup).

const IMG_W = 2000, IMG_H = 1116;
const BBOX = [471, 158, 959, 868]; // chair + its shadow inside the image (x, y, w, h): this whole box is always kept on screen
// The sheet's four corners in the image (px): top-left, top-right, bottom-right, bottom-left. The paper lies
// like the reference photo: its top edge starts on the seat just below the back crease, and the sheet hangs over the
// front lip so its lower part rests on the sand.
const QUAD = [[831, 496], [1177, 429], [1269, 760], [923, 827]];
const PW = 600, PH = 846;   // the newspaper's own layout size in CSS px (the quad's proportions)
// The sheet is cut into NS horizontal strips, each projected with its own homography, so the paper can bend: it lies on the
// seat, folds over the chair's front lip along a diagonal, and hangs down onto the sand like a stray sheet of newspaper.
const NS = 10, OV = 1.2;
// irregular, slightly wavy paper edges (always inside the box): left/top ≥ 0, right/bottom ≤ 0
const eL = (y) => 3 + 2.6 * Math.sin(y / 61 + 1) + 1.6 * Math.sin(y / 17), eR = (y) => -(3 + 2.8 * Math.sin(y / 53 + 2) + 1.5 * Math.sin(y / 19 + 1));
const eT = (x) => 2.5 + 2.2 * Math.sin(x / 47) + 1.3 * Math.sin(x / 15), eB = (x) => -(3 + 3.4 * Math.sin(x / 71 + 0.5) + 1.6 * Math.sin(x / 21));
function stripClip(i) {
  const y0 = (i * PH) / NS, y1 = ((i + 1) * PH) / NS, a = i ? y0 - OV : 0, b = i < NS - 1 ? y1 + OV : PH, pts = [], f = (v) => v.toFixed(1);
  const xs = Array.from({ length: 31 }, (_, k) => (PW * k) / 30), ys = Array.from({ length: 9 }, (_, k) => a + ((b - a) * k) / 8);
  xs.forEach((x) => pts.push([x, i ? a : eT(x)]));                       // top edge (only the first strip has the real paper edge)
  ys.forEach((y) => pts.push([PW + eR(y), y]));                          // right edge
  xs.slice().reverse().forEach((x) => pts.push([x, i < NS - 1 ? b : PH + eB(x)])); // bottom edge
  ys.slice().reverse().forEach((y) => pts.push([eL(y), y]));             // left edge
  return `polygon(${pts.map(([x, y]) => `${f(x)}px ${f(y)}px`).join(',')})`;
}
const sm = (x) => { x = Math.min(1, Math.max(0, x)); return x * x * (3 - 2 * x); };
// paper coordinates (u across 0..1, t down 0..1) → image px; k = how much the drape is applied (0 = flat sheet)
function surf(u, t, k, m = 0) {
  const [TL, TR, BR, BL] = QUAD.map((q, i) => [q[0] * (1 - m) + TQ[i][0] * m, q[1] * (1 - m) + TQ[i][1] * m]);
  k *= 1 - m;
  const x = (TL[0] * (1 - u) + TR[0] * u) * (1 - t) + (BL[0] * (1 - u) + BR[0] * u) * t;
  const y = (TL[1] * (1 - u) + TR[1] * u) * (1 - t) + (BL[1] * (1 - u) + BR[1] * u) * t;
  // a sheet left on the seat: lying almost flat, one lower corner sagging a little into the cushion and the edges
  // rising and falling in slow, smooth waves (no creases, so no fold lines)
  const sag = sm((t - 0.35) / 0.65) * (0.35 + 0.65 * (1 - u));                 // the lower-left of the sheet settles into the cushion
  const dx = -7 * sag + 5 * Math.sin(u * 2.6 + t * 2.2) * t - 4 * (1 - t) * u;
  const dy = 17 * sag + 6 * Math.sin(u * 3.1 + 0.8) * Math.sin(t * 2.4 + 0.4) - 5 * (1 - t) * (1 - u) * 0;
  return [x + dx * k, y + dy * k];
}

let TQ = QUAD;   // where the sheet goes when it is shown flat and upfront (image px, set in layout)
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const ease = (x) => x * x * (3 - 2 * x), easeOut = (x) => 1 - Math.pow(1 - x, 3);

// 4-point homography: solve for h such that dst ≈ H·src (returns the 8 coefficients)
function solveH(src, dst) {
  const A = [], b = [];
  for (let i = 0; i < 4; i++) {
    const [x, y] = src[i], [u, v] = dst[i];
    A.push([x, y, 1, 0, 0, 0, -u * x, -u * y]); b.push(u);
    A.push([0, 0, 0, x, y, 1, -v * x, -v * y]); b.push(v);
  }
  for (let i = 0; i < 8; i++) {
    let m = i; for (let r = i + 1; r < 8; r++) if (Math.abs(A[r][i]) > Math.abs(A[m][i])) m = r;
    [A[i], A[m]] = [A[m], A[i]]; [b[i], b[m]] = [b[m], b[i]];
    for (let r = i + 1; r < 8; r++) { const f = A[r][i] / A[i][i]; for (let k = i; k < 8; k++) A[r][k] -= f * A[i][k]; b[r] -= f * b[i]; }
  }
  const h = Array(8);
  for (let i = 7; i >= 0; i--) { let s = b[i]; for (let k = i + 1; k < 8; k++) s -= A[i][k] * h[k]; h[i] = s / A[i][i]; }
  return h;
}
const toMatrix3d = ([a, b, c_, d, e, f, g, h]) => `matrix3d(${a},${d},0,${g}, ${b},${e},0,${h}, 0,0,1,0, ${c_},${f},0,1)`;
const apply = ([a, b, c_, d, e, f, g, h], [x, y]) => { const w = g * x + h * y + 1; return [(a * x + b * y + c_) / w, (d * x + e * y + f) / w]; };

export function createAI({ onOpen }) {
  const root = document.getElementById('ai');
  const n = aiNews, items = c.playground.items;
  const frontHTML = `          <div class="np-top"><span>${n.edition}</span><span>AI news digest</span></div>
          <h2 class="np-mast">${n.paper}</h2>
          <div class="np-rule"><span>Vol. 1</span><span>Everything about AI, this week</span><span>Free to read</span></div>
          <p class="np-kicker">${n.top.kicker} · Top story</p>
          <h3 class="np-head">${n.top.head} <em>${n.top.script}</em></h3>
          <p class="np-deck">${n.top.body}</p>
          <div class="np-cols">${n.stories.map((s) => `<article><p>${s.kicker}</p><h4>${s.head}</h4><span>${s.body}</span></article>`).join('')}</div>
          <p class="np-foot">${n.source}</p>`;
  const backHTML = `          <div class="np-top"><span>${c.playground.label}</span><span>Field notes</span></div>
          <h2 class="np-mast">The AI Lab</h2>
          <div class="np-rule"><span>${items.length} experiments</span><span>${c.playground.sub}</span><span>Click to open</span></div>
          <div class="lab-list">${items.map((it, i) => `
            <button class="lab-item" data-i="${i}" tabindex="-1">
              <i>${String(i + 1).padStart(2, '0')}</i>
              <span><b>${it.title}</b><em>${it.desc}</em></span>
              <u>${it.tag}</u>
            </button>`).join('')}</div>
          <p class="np-foot">Built with AI, tested on friends.</p>`;
  root.innerHTML = `
    <div class="ai-photo">
      <div class="ai-props" aria-hidden="true">
        <img class="ap ap-coco" src="/ai-coconuts.webp" alt="" width="760" height="496" draggable="false" decoding="async">
        <img class="ap ap-flip" src="/ai-flipflops.webp" alt="" width="760" height="484" draggable="false" decoding="async">
        <div class="ap ap-crab"><i></i></div>
      </div>
      <img class="ai-bg ai-shadow" src="/ai-shadow.webp" alt="" draggable="false">
      <img class="ai-bg ai-chair" src="/ai-chair.webp" alt="" draggable="false">
    </div>
    <div class="ai-paper" id="aiPaper">${Array.from({ length: NS }, (_, i) => `
      <div class="ai-strip"><div class="ai-persp"><div class="ai-sheet">
        <div class="face front" style="clip-path:${stripClip(i)}">${frontHTML}<i class="drape"></i></div>
        <div class="face back" style="clip-path:${stripClip(i)}">${backHTML}<i class="drape"></i></div>
      </div></div></div>`).join('')}
    </div>`;
  const bgs = [...root.querySelectorAll('.ai-bg')];
  const paper = root.querySelector('#aiPaper'), sheets = [...root.querySelectorAll('.ai-sheet')], strips = [...root.querySelectorAll('.ai-strip')];
  paper.style.width = PW + 'px'; paper.style.height = PH + 'px';
  let ox = 0, oy = 0, sc = 1, drape = 1, up = 0;
  function place() {
    strips.forEach((el, i) => {
      const t0 = i / NS, t1 = (i + 1) / NS, y0 = t0 * PH, y1 = t1 * PH;
      const dst = [surf(0, t0, drape, up), surf(1, t0, drape, up), surf(1, t1, drape, up), surf(0, t1, drape, up)].map(([x, y]) => [ox + x * sc, oy + y * sc]);
      el.style.transform = toMatrix3d(solveH([[0, y0], [PW, y0], [PW, y1], [0, y1]], dst));
    });
  }

  function layout() {
    const W = innerWidth, H = innerHeight;
    const s = Math.min((W * 0.9) / BBOX[2], (H * 0.97) / BBOX[3]);               // the whole chair always fits (a little larger than before)
    const cx = W * (W / H > 1.15 ? 0.44 : 0.5);                                   // nudged to the left on wide screens (the props are on the right)
    ox = cx - (BBOX[0] + BBOX[2] / 2) * s; oy = H / 2 - (BBOX[1] + BBOX[3] / 2) * s; sc = s;
    for (const b of bgs) Object.assign(b.style, { width: IMG_W * s + 'px', height: IMG_H * s + 'px', left: ox + 'px', top: oy + 'px' });
    const z = Math.min((H * 0.9) / PH, (W * 0.94) / PW), w = PW * z, h = PH * z, x0 = (W - w) / 2, y0 = (H - h) / 2;
    TQ = [[x0, y0], [x0 + w, y0], [x0 + w, y0 + h], [x0, y0 + h]].map(([x, y]) => [(x - ox) / sc, (y - oy) / sc]);
    place(); layoutProps(s);
  }
  // Beach props on the sand around the chair (the images are renders of props lit from the upper right, shadows baked in).
  // Wide screens: coconuts and flip-flops on the right. Portrait phones: coconuts below the chair. The crab walks sideways on the free sand beside them (see crabLoop).
  const props = root.querySelector('.ai-props'), pq = (k) => props.querySelector(k);
  let crabBox = null;
  function layoutProps(s) {
    const W = innerWidth, H = innerHeight, wide = W / H > 1, L = ox + 526 * s, R = ox + 1405 * s;            // the chair's visible left / right edge (screen px)
    const put = (el, w, x, y, rot = 0) => { Object.assign(el.style, { width: w + 'px', left: x + 'px', top: y + 'px', transform: rot ? `rotate(${rot}deg)` : '' }); el.hidden = false; };
    const coco = pq('.ap-coco'), flip = pq('.ap-flip'), crab = pq('.ap-crab');
    if (wide) {
      const cw = Math.min(Math.max((W - R) * 0.95, 170), 380);
      put(coco, cw, R + (W - R) * 0.03, H * 0.5);
      const fw = Math.min(Math.max((W - R) * 1.0, 150), 330);
      put(flip, fw, W - fw - W * 0.04, H * 0.06, -14);
      const kw = Math.min(Math.max(s * 105, 60), 130);
      put(crab, kw, R, H * 0.8 - kw * 0.35); crabBox = { w: kw, x0: R - (R - L) * 0.1, x1: W - kw - 20 };
    } else {
      const bot = oy + (BBOX[1] + BBOX[3]) * s;
      const cw = Math.min(W * 0.46, 200);
      put(coco, cw, W * 0.04, Math.min(bot + (H - bot) * 0.12, H - 140 - cw * 0.65));
      flip.hidden = true;
      const kw = 74; put(crab, kw, W * 0.55, Math.min(H - 130 - kw * 0.35, bot + (H - bot) * 0.3)); crabBox = { w: kw, x0: W * 0.44, x1: W - kw - 12 };
    }
    crabHome();
  }
  // The crab: scuttles sideways in short runs, stops, looks around, goes again. Two drawn leg poses alternate while it moves.
  const crabEl = root.querySelector('.ap-crab'), crabI = crabEl.firstElementChild;
  let crabX = 0, crabTimer = 0, stepTimer = 0, reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  function crabHome() { clearTimeout(crabTimer); clearInterval(stepTimer); crabX = 0; crabEl.style.transition = 'none'; crabEl.style.translate = '0 0'; crabI.className = ''; if (crabBox && !reduce) crabTimer = setTimeout(crabGo, 1800); }
  function crabGo() {
    if (document.hidden || !crabBox) { crabTimer = setTimeout(crabGo, 2500); return; }
    const range = crabBox.x1 - crabBox.x0, base = parseFloat(crabEl.style.left);
    const target = Math.max(crabBox.x0 - base, Math.min(crabBox.x1 - base, crabX + (Math.random() < 0.5 ? -1 : 1) * (60 + Math.random() * range * 0.5)));
    const dist = Math.abs(target - crabX), dur = Math.max(500, dist / 0.085);      // ~85 px per second
    crabEl.style.transition = `translate ${dur}ms cubic-bezier(.4,0,.6,1)`; crabEl.style.translate = `${target}px ${(Math.random() - 0.5) * 24}px`; crabX = target;
    let f = 0; clearInterval(stepTimer); stepTimer = setInterval(() => { f ^= 1; crabI.className = f ? 'f2' : ''; }, 130);
    crabTimer = setTimeout(() => { clearInterval(stepTimer); crabI.className = ''; crabTimer = setTimeout(crabGo, 1600 + Math.random() * 3200); }, dur);
  }
  addEventListener('resize', layout); layout();

  // Click the newspaper → the page blurs (shared veil) and a blown-up copy of the lab page opens; its rows open the case popup.
  const zoom = document.createElement('div');
  zoom.id = 'aiZoom'; zoom.setAttribute('aria-hidden', 'true'); zoom.setAttribute('role', 'dialog'); zoom.setAttribute('aria-modal', 'true'); zoom.setAttribute('aria-label', 'AI experiments');
  zoom.innerHTML = `<div class="az-sheet"><div class="face zoomf">${backHTML}</div></div>`;
  document.body.appendChild(zoom);
  const az = zoom.querySelector('.az-sheet'), B = document.body;
  const fit = () => zoom.style.setProperty('--z', Math.min((innerHeight * 0.92) / PH, (innerWidth * 0.94) / PW).toFixed(4));
  addEventListener('resize', fit); fit();
  const openZoom = () => { zoom.setAttribute('aria-hidden', 'false'); B.classList.add('lab-on'); };
  const closeZoom = () => { zoom.setAttribute('aria-hidden', 'true'); B.classList.remove('lab-on'); };
  root.addEventListener('click', (e) => { if (!root.classList.contains('live')) return; const b = document.elementsFromPoint(e.clientX, e.clientY).find((n) => n.classList?.contains('lab-item')); if (b) onOpen(+b.dataset.i, b); });
  zoom.addEventListener('click', (e) => {
    const b = e.target.closest('.lab-item'); if (b) return onOpen(+b.dataset.i, b);
    if (!az.contains(e.target) || e.target === az) closeZoom();                       // click outside the sheet closes it
  });
  addEventListener('keydown', (e) => { if (e.key === 'Escape' && B.classList.contains('lab-on') && !B.classList.contains('cs-on')) closeZoom(); });
  // Hovering an experiment shows its landscape thumbnail, which glides after the pointer (fades/scales in and out smoothly)
  const tn = document.createElement('div'); tn.className = 'lab-thumb'; tn.setAttribute('aria-hidden', 'true');
  tn.innerHTML = items.map((it, i) => `<div class="lt-img lt-${i % 4}" ${it.img ? `style="background-image:url(${it.img})"` : ''}>${it.img ? '' : `<b>${it.title}</b><em>[swap] thumbnail · 16:10</em>`}</div>`).join('');
  document.body.appendChild(tn);
  const tl = [...tn.children];
  let tx = 0, ty = 0, cx = 0, cy = 0, tOn = false, tRaf = 0, tIdx = -1;
  const TW = () => tn.offsetWidth, TH = () => tn.offsetHeight;
  const goal = () => { const w = TW(), h = TH(); let x = tx + 26, y = ty - h / 2; if (x + w > innerWidth - 12) x = tx - w - 26; return [Math.max(12, x), Math.min(innerHeight - h - 12, Math.max(12, y))]; };
  const tick = () => {
    const [gx, gy] = goal(); cx += (gx - cx) * 0.18; cy += (gy - cy) * 0.18;
    tn.style.transform = `translate3d(${cx.toFixed(1)}px,${cy.toFixed(1)}px,0)`;
    if (tOn || Math.abs(gx - cx) > 0.5) tRaf = requestAnimationFrame(tick); else tRaf = 0;
  };
  function showThumb(i) {
    if (i !== tIdx) { tl.forEach((el, k) => el.classList.toggle('on', k === i)); tIdx = i; }
    if (!tOn) { const [gx, gy] = goal(); cx = gx; cy = gy; tOn = true; tn.classList.add('show'); if (!tRaf) tick(); }
  }
  function hideThumb() { if (!tOn) return; tOn = false; tn.classList.remove('show'); tIdx = -1; }
  // every strip's box covers the whole sheet, so the event target is not the row: find the row under the pointer by hit-testing (respects the clip-paths)
  let hovI = -1;
  const setHov = (i) => { if (i === hovI) return; hovI = i; root.querySelectorAll('.lab-item').forEach((x) => x.classList.toggle('hov', +x.dataset.i === i)); };
  root.addEventListener('pointermove', (e) => {
    tx = e.clientX; ty = e.clientY;
    const b = root.classList.contains('live') && !document.body.classList.contains('cs-on') ? document.elementsFromPoint(tx, ty).find((n) => n.classList?.contains('lab-item')) : null;
    if (b) { setHov(+b.dataset.i); showThumb(+b.dataset.i); } else { setHov(-1); hideThumb(); }
  });
  root.addEventListener('pointerleave', () => { setHov(-1); hideThumb(); });
  root.addEventListener('click', () => hideThumb());

  let last = -1;
  const api = {
    // A: 0 (hidden) → 0.28 photo + paper arrive → 0.42 hold on the front page → 1 the gust flips it over
    update(A, B = 0) {
      const key = A + B * 7; if (Math.abs(key - last) < 0.0004) return; last = key;
      // A: 0–.3 the chair + paper arrive · .3–.5 it just rests on the seat (a few scrolls) · .5–.66 it flips over and comes upfront on the
      //    experiments page · .66–.76 read / hover / click · .76–.92 it flips back the same way and rests on the chair again · .92–1 rest
      const show = clamp(A / 0.3), F = clamp((A - 0.5) / 0.16) - clamp((A - 0.76) / 0.16), M = ease(F), X = 0, e = ease(F);
      const z = `scale(${1.06 - 0.06 * easeOut(show)})`;
      for (const b of bgs) b.style.transform = z;
      paper.style.opacity = (easeOut(clamp((A - 0.12) / 0.18)) * (1 - clamp(X * 1.5))).toFixed(3);
      paper.style.transform = X > 0 ? `translateY(${(-X * innerHeight * 0.85).toFixed(1)}px) rotate(${(X * 5).toFixed(2)}deg)` : '';
      const flutter = Math.sin(F * Math.PI * 3.4) * (1 - F) * 5;            // the paper shivers as it turns
      const angle = 180 * e + flutter;
      const lift = Math.sin(F * Math.PI) * 120;                              // lifts toward you as it turns
      const drop = (1 - easeOut(show)) * -60;
      const tf = `translateZ(${lift + drop}px) rotateY(${angle}deg) rotateZ(${Math.sin(F * Math.PI) * -3}deg)`, sh = (Math.abs(Math.sin(angle * Math.PI / 180)) * 0.5).toFixed(3);
      for (const sheet of sheets) { sheet.style.transform = tf; sheet.style.setProperty('--shade', sh); }
      const kk = 1 - sm(Math.sin(F * Math.PI) * 2.2);
      if (Math.abs(M - up) > 0.003 || Math.abs(kk - drape) > 0.004) { up = M; drape = kk; place(); }
      paper.style.setProperty('--lift', Math.max(Math.sin(F * Math.PI), M * 0.6).toFixed(3));
      const live = F >= 0.999 && M > 0.99 && B < 0.02; root.classList.toggle('live', live); if (!live) hideThumb(); if (!live && document.body.classList.contains('lab-on')) closeZoom();
    },
  };
  return api;
}
