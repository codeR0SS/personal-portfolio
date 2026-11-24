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
const QUAD = [[858, 512], [1165, 575], [1081, 1010], [796, 950]];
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
function surf(u, t, k) {
  const [TL, TR, BR, BL] = QUAD;
  const x = (TL[0] * (1 - u) + TR[0] * u) * (1 - t) + (BL[0] * (1 - u) + BR[0] * u) * t;
  const y = (TL[1] * (1 - u) + TR[1] * u) * (1 - t) + (BL[1] * (1 - u) + BR[1] * u) * t;
  const fold = 0.4 + 0.3 * u;                                   // the lip of the chair crosses the sheet diagonally
  const hang = sm((t - fold) / 0.3);                            // 0 on the seat → 1 once it hangs over the edge
  const arc = Math.exp(-(((t - fold) / 0.09) ** 2));            // the rounded edge it bends around
  const side = Math.sin(Math.PI * t);
  const back = 1 - sm(t / 0.22);                                // the top of the sheet leans back against the backrest
  const dx = -30 * hang + 9 * side * u * u - 7 * side * (1 - u) ** 2 - 5 * arc + 6 * Math.sin(u * 3.1 + t * 4) * t - 6 * back;
  const dy = 44 * hang - 15 * side * u * u * (1 - hang) + 6 * arc * (1 - u) + 7 * Math.sin(u * 5 + 1) * sm((t - 0.65) / 0.35) - 30 * back * (0.6 + 0.4 * u);
  return [x + dx * k, y + dy * k];
}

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
          <div class="lab-cta"><span>Click here</span></div>
          <p class="np-foot">Built with AI, tested on friends.</p>`;
  root.innerHTML = `
    <div class="ai-photo">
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
  let ox = 0, oy = 0, sc = 1, drape = 1;
  function place() {
    strips.forEach((el, i) => {
      const t0 = i / NS, t1 = (i + 1) / NS, y0 = t0 * PH, y1 = t1 * PH;
      const dst = [surf(0, t0, drape), surf(1, t0, drape), surf(1, t1, drape), surf(0, t1, drape)].map(([x, y]) => [ox + x * sc, oy + y * sc]);
      el.style.transform = toMatrix3d(solveH([[0, y0], [PW, y0], [PW, y1], [0, y1]], dst));
    });
  }

  function layout() {
    const W = innerWidth, H = innerHeight;
    const s = Math.min((W * 0.9) / BBOX[2], (H * 0.97) / BBOX[3]);               // the whole chair always fits (a little larger than before)
    const cx = W * (W / H > 1.15 ? 0.44 : 0.5);                                   // nudged to the left on wide screens
    ox = cx - (BBOX[0] + BBOX[2] / 2) * s; oy = H / 2 - (BBOX[1] + BBOX[3] / 2) * s; sc = s;
    for (const b of bgs) Object.assign(b.style, { width: IMG_W * s + 'px', height: IMG_H * s + 'px', left: ox + 'px', top: oy + 'px' });
    place();
  }
  addEventListener('resize', layout); layout();

  // Click the newspaper → the page blurs (shared veil) and a blown-up copy of the lab page opens; its rows open the case popup.
  const zoom = document.createElement('div');
  zoom.id = 'aiZoom'; zoom.setAttribute('aria-hidden', 'true');
  zoom.innerHTML = `<div class="az-sheet"><div class="face zoomf">${backHTML}</div></div>`;
  document.body.appendChild(zoom);
  const az = zoom.querySelector('.az-sheet'), B = document.body;
  const fit = () => zoom.style.setProperty('--z', Math.min((innerHeight * 0.92) / PH, (innerWidth * 0.94) / PW).toFixed(4));
  addEventListener('resize', fit); fit();
  const openZoom = () => { zoom.setAttribute('aria-hidden', 'false'); B.classList.add('lab-on'); };
  const closeZoom = () => { zoom.setAttribute('aria-hidden', 'true'); B.classList.remove('lab-on'); };
  root.addEventListener('click', (e) => { if (root.classList.contains('live') && document.elementsFromPoint(e.clientX, e.clientY).some((n) => n.classList?.contains('face'))) openZoom(); });
  zoom.addEventListener('click', (e) => {
    const b = e.target.closest('.lab-item'); if (b) return onOpen(+b.dataset.i, b);
    if (!az.contains(e.target) || e.target === az) closeZoom();                       // click outside the sheet closes it
  });
  addEventListener('keydown', (e) => { if (e.key === 'Escape' && B.classList.contains('lab-on') && !B.classList.contains('cs-on')) closeZoom(); });
  // an experiment's row spans several strips: hover all of its copies together
  const hov = (e, on) => { const b = e.target.closest?.('.lab-item'); if (b) root.querySelectorAll(`.lab-item[data-i="${b.dataset.i}"]`).forEach((x) => x.classList.toggle('hov', on)); };
  root.addEventListener('pointerover', (e) => hov(e, true)); root.addEventListener('pointerout', (e) => hov(e, false));

  let last = -1;
  const api = {
    // A: 0 (hidden) → 0.28 photo + paper arrive → 0.42 hold on the front page → 1 the gust flips it over
    update(A, B = 0) {
      const key = A + B * 7; if (Math.abs(key - last) < 0.0004) return; last = key;
      const show = clamp(A / 0.45), F = clamp((A - 0.58) / 0.42), e = ease(F);
      const z = `scale(${1.06 - 0.06 * easeOut(show)})`;
      for (const b of bgs) b.style.transform = z;
      paper.style.opacity = easeOut(clamp((A - 0.3) / 0.2));
      const flutter = Math.sin(F * Math.PI * 3.4) * (1 - F) * 7;            // the paper shivers in the gust
      const angle = 180 * e + flutter;
      const lift = Math.sin(F * Math.PI) * 120;                              // lifts off the sand as it turns
      const drop = (1 - easeOut(show)) * -60;
      const tf = `translateZ(${lift + drop}px) rotateY(${angle}deg) rotateZ(${Math.sin(F * Math.PI) * -5}deg)`, sh = (Math.abs(Math.sin(angle * Math.PI / 180)) * 0.5).toFixed(3);
      for (const sheet of sheets) { sheet.style.transform = tf; sheet.style.setProperty('--shade', sh); }
      const k = 1 - sm(Math.sin(F * Math.PI) * 2.2);                         // it relaxes flat while the gust has it in the air
      if (Math.abs(k - drape) > 0.004) { drape = k; place(); }
      paper.style.setProperty('--lift', (Math.sin(F * Math.PI)).toFixed(3));
      const live = A > 0.97 && B < 0.02; root.classList.toggle('live', live); if (!live && document.body.classList.contains('lab-on')) closeZoom();
    },
  };
  return api;
}
