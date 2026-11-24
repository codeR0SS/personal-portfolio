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
  root.innerHTML = `
    <div class="ai-photo">
      <img class="ai-bg ai-shadow" src="/ai-shadow.webp" alt="" draggable="false">
      <img class="ai-bg ai-chair" src="/ai-chair.webp" alt="" draggable="false">
    </div>
    <div class="ai-paper" id="aiPaper">
      <div class="ai-persp"><div class="ai-sheet" id="aiSheet">
        <div class="face front">
          <div class="np-top"><span>${n.edition}</span><span>AI news digest</span></div>
          <h2 class="np-mast">${n.paper}</h2>
          <div class="np-rule"><span>Vol. 1</span><span>Everything about AI, this week</span><span>Free to read</span></div>
          <p class="np-kicker">${n.top.kicker} · Top story</p>
          <h3 class="np-head">${n.top.head} <em>${n.top.script}</em></h3>
          <p class="np-deck">${n.top.body}</p>
          <div class="np-cols">${n.stories.map((s) => `<article><p>${s.kicker}</p><h4>${s.head}</h4><span>${s.body}</span></article>`).join('')}</div>
          <p class="np-foot">${n.source}</p>
        </div>
        <div class="face back">
          <div class="np-top"><span>${c.playground.label}</span><span>Field notes</span></div>
          <h2 class="np-mast">The AI Lab</h2>
          <div class="np-rule"><span>${items.length} experiments</span><span>${c.playground.sub}</span><span>Click to open</span></div>
          <div class="lab-list">${items.map((it, i) => `
            <button class="lab-item" data-i="${i}" tabindex="-1">
              <i>${String(i + 1).padStart(2, '0')}</i>
              <span><b>${it.title}</b><em>${it.desc}</em></span>
              <u>${it.tag}</u>
            </button>`).join('')}</div>
          <p class="np-foot">Built with AI, tested on friends.</p>
        </div>
      </div></div>
    </div>`;
  const bgs = [...root.querySelectorAll('.ai-bg')];
  const paper = root.querySelector('#aiPaper'), sheet = root.querySelector('#aiSheet');
  const front = root.querySelector('.face.front'), back = root.querySelector('.face.back');
  paper.style.width = PW + 'px'; paper.style.height = PH + 'px';

  function layout() {
    const W = innerWidth, H = innerHeight;
    const s = Math.min((W * 0.9) / BBOX[2], (H * 0.97) / BBOX[3]);               // the whole chair always fits (a little larger than before)
    const cx = W * (W / H > 1.15 ? 0.44 : 0.5);                                   // nudged to the left on wide screens
    const ox = cx - (BBOX[0] + BBOX[2] / 2) * s, oy = H / 2 - (BBOX[1] + BBOX[3] / 2) * s;
    for (const b of bgs) Object.assign(b.style, { width: IMG_W * s + 'px', height: IMG_H * s + 'px', left: ox + 'px', top: oy + 'px' });
    paper.style.transform = toMatrix3d(solveH([[0, 0], [PW, 0], [PW, PH], [0, PH]], QUAD.map(([x, y]) => [ox + x * s, oy + y * s])));
  }
  addEventListener('resize', layout); layout();

  root.addEventListener('click', (e) => {
    const b = e.target.closest('.lab-item'); if (b && root.classList.contains('live')) onOpen(+b.dataset.i, b);
  });

  let last = -1;
  return {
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
      sheet.style.transform = `translateZ(${lift + drop}px) rotateY(${angle}deg) rotateZ(${Math.sin(F * Math.PI) * -5}deg)`;
      sheet.style.setProperty('--shade', (Math.abs(Math.sin(angle * Math.PI / 180)) * 0.5).toFixed(3));
      paper.style.setProperty('--lift', (Math.sin(F * Math.PI)).toFixed(3));
      root.classList.toggle('live', A > 0.97 && B < 0.02);
    },
  };
}
