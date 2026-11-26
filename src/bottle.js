// A message in a bottle floats on the blurred beach. Click it: the cork pops, the scroll slides up out of the neck, straightens,
// swells toward you and becomes the About-me page (main.js peels that page in while this plays).
// Three transparent layers (cut from one photo): the glass bottle with its charms, the cork, and the scroll inside.
import { createRope, ROPE_LEN, IMG } from './rope.js';
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const easeIO = (x) => (x < 0.5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2);
const easeOut = (x) => 1 - Math.pow(1 - x, 3);

export function createBottle({ onProgress, onOpened, onClosed, getTarget, instant = false }) {
  const root = document.getElementById('bottle');
  root.innerHTML = `
    <button class="bt-btn" type="button" aria-label="Open the message in a bottle">
      <span class="bt-float">
        <img class="bt-l bt-scroll" src="/bottle-scroll.webp" alt="" draggable="false">
        <img class="bt-l bt-twine" src="/bottle-twine.webp" alt="" draggable="false">
        <canvas class="bt-l bt-rope"></canvas>
        <img class="bt-l bt-body" src="/bottle-body.webp" alt="" draggable="false">
        <img class="bt-l bt-cork" src="/bottle-cork.webp" alt="" draggable="false">
      </span>
    </button>
    <p class="bt-hint">A message washed ashore<span>Click the bottle to open it</span></p>`;
  const btn = root.querySelector('.bt-btn'), box = root.querySelector('.bt-float');
  const scroll = root.querySelector('.bt-scroll'), twine = root.querySelector('.bt-twine'), ropeCv = root.querySelector('.bt-rope'), cork = root.querySelector('.bt-cork');
  const rope = createRope(ropeCv);
  let state = 'idle', raf = 0;                                   // idle → opening → opened

  // Where the scroll should end up: upright, as tall as the About page, with its centre where that page's roll starts (screen px).
  let flight = null, lastPull = -1;
  function measure() {
    const r = box.getBoundingClientRect(), t = getTarget?.();
    const ox = r.left + 0.509 * r.width, oy = r.top + 0.687 * r.height;       // the scroll's centre on screen
    const sc = t ? t.h / (0.488 * r.height) : 1.9;                            // the scroll is ~0.49 of the bottle's height
    rope.size(r.width / IMG.w, sc); lastPull = -1;
    flight = { ox, oy, tx: t ? t.x : innerWidth / 2, ty: t ? t.y : innerHeight / 2, sc };
  }
  function pose(s) {                                             // s: 0 (sealed) → 1 (scroll has become the page's roll)
    const W = box.offsetWidth, H = box.offsetHeight;
    const ck = easeOut(clamp(s / 0.2));
    cork.style.transform = `translate(${(0.24 * W * ck).toFixed(1)}px,${(-0.24 * H * ck + 0.16 * H * ck * ck).toFixed(1)}px) rotate(${(48 * ck).toFixed(1)}deg)`;
    cork.style.opacity = (1 - clamp((s - 0.08) / 0.18)).toFixed(3);
    const a = easeIO(clamp((s - 0.1) / 0.2)), b = easeIO(clamp((s - 0.22) / 0.3)), c = easeIO(clamp((s - 0.45) / 0.3));
    const f = flight || { ox: 0, oy: 0, tx: 0, ty: 0, sc: 1.9 };
    const bx = -0.01 * W * a, by = -0.62 * H * b;                             // 1) straighten and rise out of the neck
    const px = f.ox + bx, py = f.oy + by;
    const fx = px + (f.tx - px) * c, fy = py + (f.ty - py) * c;               // 2) glide to where the page will unroll
    const rot = -23.5 * a, sc = (1 - 0.15 * b) * (1 - c) + f.sc * c;
    const tf = `translate(${(fx - f.ox).toFixed(1)}px,${(fy - f.oy).toFixed(1)}px) rotate(${rot.toFixed(2)}deg) scale(${sc.toFixed(3)})`;
    scroll.style.transform = tf;
    scroll.style.opacity = (1 - easeIO(clamp((s - 0.8) / 0.06))).toFixed(3);  // handed over to the page's own roll
    // 3) once the scroll is out, one end of the string is pulled: the cord slides round the paper, the knot slips undone and the string
    //    is drawn free, then it flutters away (all reversed when scrolling back: the scroll is tied up again)
    const pull = easeIO(clamp((s - 0.5) / 0.2)), away = clamp((s - 0.7) / 0.1), drawn = s >= 0.49;
    twine.style.transform = tf; twine.style.opacity = (1 - clamp((s - 0.49) / 0.02)).toFixed(3);      // the photo of the tied string, until the pull begins
    ropeCv.style.opacity = drawn ? (clamp((s - 0.49) / 0.02) * (1 - away)).toFixed(3) : 0;
    ropeCv.style.transform = `${tf} translate(${(0.16 * W * away * away).toFixed(1)}px,${(0.55 * H * away * away).toFixed(1)}px) rotate(${(14 * away).toFixed(1)}deg)`;
    if (drawn && pull !== lastPull) { rope.draw(pull * (ROPE_LEN + 12)); lastPull = pull; }
    scroll.classList.toggle('front', b > 0.4); twine.classList.toggle('front', b > 0.4); ropeCv.classList.toggle('front', b > 0.4);
  }
  function settle(open) {                                         // the bottle at rest, sealed or already opened
    pose(open ? 1 : 0); root.classList.toggle('opened', open);
    if (open) { scroll.style.opacity = 0; cork.style.opacity = 0; twine.style.opacity = 0; ropeCv.style.opacity = 0; }
  }
  function open() {
    if (state !== 'idle') return; state = 'opening'; root.classList.add('opening'); btn.disabled = true; measure();
    if (instant) { pose(1); settle(true); state = 'opened'; onProgress?.(1); onOpened?.(); return; }
    const t0 = performance.now(), D = 6400;
    const step = (now) => {
      const s = clamp((now - t0) / D); pose(s); onProgress?.(s);
      if (s < 1) raf = requestAnimationFrame(step); else { state = 'opened'; settle(true); onOpened?.(); }
    };
    raf = requestAnimationFrame(step);
  }
  // Scrolling back: the page has rolled up again, so the scroll goes back into the bottle and the cork pops back in (the opening, reversed)
  function close() {
    if (state !== 'opened') return; state = 'closing'; root.classList.remove('opened'); root.classList.add('opening'); btn.disabled = true; measure();
    if (instant) { settle(false); state = 'idle'; root.classList.remove('opening'); btn.disabled = false; onClosed?.(); return; }
    const t0 = performance.now(), D = 3800, S0 = 0.8;
    const step = (now) => {
      const k = clamp((now - t0) / D), s = S0 * (1 - k); pose(s);
      if (k < 1) raf = requestAnimationFrame(step);
      else { state = 'idle'; settle(false); root.classList.remove('opening'); btn.disabled = false; onClosed?.(); }
    };
    raf = requestAnimationFrame(step);
  }
  btn.addEventListener('click', open);
  settle(false);
  return {
    open, close,
    isOpen: () => state === 'opened',
    busy: () => state === 'opening' || state === 'closing',
    forceOpened() { cancelAnimationFrame(raf); state = 'opened'; root.classList.remove('opening'); settle(true); btn.disabled = true; },
    reset() { cancelAnimationFrame(raf); state = 'idle'; root.classList.remove('opening'); btn.disabled = false; settle(false); },
    setVisible(v) { root.style.opacity = v.toFixed(3); root.style.visibility = v < 0.01 ? 'hidden' : 'visible'; root.style.pointerEvents = v > 0.6 && state === 'idle' ? 'auto' : 'none'; },
  };
}
