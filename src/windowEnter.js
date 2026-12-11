import './windowEnter.css';
import { mountTvEnter } from './tvEnter.js';

// The intro: the beach seen through a train window. Scrolling goes through the window until only the beach is left.
// It reuses mountTvEnter for everything else (scroll, clip, sound, skip, keys, entry buttons) and has the same contract;
// the TV intro is still there at ?intro=tv.
//
// There are two photos with the glass made transparent: a wide one (2000x1116) and, for phones, an upright one of the
// whole carriage (1116x2000). Each is drawn on a canvas in slices: only plain bands of wall or frame ever stretch or
// shrink, so the objects keep their shape on any screen. `fitTrain(W, H)` returns those slices for the screen as
// [sourceFrom, sourceTo, screenFrom, screenTo] per column and per row, plus the opening on screen.

const IW = 2000, IH = 1116;

function fitTrain(W, H) {
  if (W < 760 && W / H < 0.65) return fitTrainPhone(W, H);
  // cover the screen, but never so large that the window itself (or a sliver of each seat) is pushed off it
  const k = Math.min(Math.max(W / IW, H / IH), W / 1480, H / 930);
  // sideways the plain wall either side of the window gives or takes the difference (then the seats are cropped).
  // On upright screens more of that wall can go, which brings the seats in closer.
  const x = slices(IW, W / H < 0.9 ? [[260, 460], [1540, 1740]] : [[350, 450], [1550, 1650]], k, W, IW / 2);
  // up and down the window's straight sides stretch, but only to 2.3x as tall as it is wide: any height left over
  // after that is more wall above the hook rail, so it still reads as a train window and not a door
  const top = Math.max(0, H - IH * k - Math.max(0, 2.3 * (1498 - 502) * k - (916 - 95) * k));
  const y = slices(IH, [[220, 360]], k, H - top, 505);
  const rows = y.list.map(([a, b, from, to]) => [a, b, from + top, to + top]);
  if (top) rows.unshift([0, 20, 0, top]);
  return { src: '/intro-train.webp', cols: x.list, rows, open: { l: x.at(502), t: y.at(95) + top, r: x.at(1498), b: y.at(916) + top } };
}

// The upright train photo (1116x2000). Its window is wider than tall and too small for the type, so the plain stretch of
// wall and window frame above the headrests is lengthened; the floor and ceiling hang off the screen to make room.
function fitTrainPhone(W, H) {
  const glass = { l: 279, t: 712, r: 839, b: 1205 }, band = { y0: 760, y1: 890 };
  const k = W / 866;   // the glass ends up 64% of the screen's width, with the seats still in view either side
  const gw = (glass.r - glass.l) * k, natural = (glass.b - glass.t) * k;
  const extra = Math.max(0, H - 2000 * k, Math.min(1.35 * gw, 0.55 * H) - natural);   // how much longer the glass gets
  const total = 2000 * k + extra, x0 = (W - 1116 * k) / 2;
  const mid = glass.t * k + (natural + extra) / 2;
  const y0 = Math.min(0, Math.max(H - total, 0.47 * H - mid));   // the glass sits just above the middle of the screen
  const y1 = y0 + band.y0 * k, y2 = y0 + band.y1 * k + extra;
  return {
    src: '/intro-train-tall.webp',
    phone: true,
    cols: [[0, 1116, x0, x0 + 1116 * k]],
    rows: [[0, band.y0, y0, y1], [band.y0, band.y1, y1, y2], [band.y1, 2000, y2, y0 + total]],
    open: { l: x0 + glass.l * k, t: y0 + glass.t * k, r: x0 + glass.r * k, b: y0 + glass.b * k + extra },
  };
}

// Lay `size` source pixels, at scale k, onto `screen` pixels. The `bands` stretch or shrink to take up the difference;
// whatever is still too long hangs off the ends, keeping the source position `mid` as near the screen's middle as it can.
function slices(size, bands, k, screen, mid) {
  const bandLen = bands.reduce((n, [a, b]) => n + b - a, 0) * k;
  const grow = Math.max(-bandLen, screen - size * k), scale = (bandLen + grow) / bandLen;
  const cuts = [0, ...bands.flat(), size], pos = [0];
  for (let i = 1; i < cuts.length; i++) pos.push(pos[i - 1] + (cuts[i] - cuts[i - 1]) * k * (i % 2 ? 1 : scale));
  const at = (s) => {
    let i = 1; while (i < cuts.length - 1 && s > cuts[i]) i++;
    return pos[i - 1] + (pos[i] - pos[i - 1]) * (s - cuts[i - 1]) / (cuts[i] - cuts[i - 1]);
  };
  const total = pos[pos.length - 1];
  const off = Math.min(0, Math.max(screen - total, screen / 2 - at(mid)));
  return { list: cuts.slice(1).map((c, i) => [cuts[i], c, pos[i] + off, pos[i + 1] + off]), at: (s) => at(s) + off };
}

export function mountWindowEnter(containerEl, data, onDone, opts) {
  const api = mountTvEnter(containerEl, data, onDone, opts);
  const root = containerEl.querySelector('.tvx-root');
  const stage = root.querySelector('.tvx-stage');
  root.classList.add('winx', 'winx-train', 'winx-wait');

  const canvas = document.createElement('canvas');
  canvas.className = 'winx-frame';
  canvas.setAttribute('aria-hidden', 'true');
  stage.insertBefore(canvas, stage.querySelector('.tvx-frame'));

  const photos = {};
  const photo = (src) => {   // loaded on first use: a phone never fetches the wide one, and turning it swaps them
    if (!photos[src]) {
      const img = photos[src] = new Image();
      img.onload = img.onerror = () => { layout(); start(); };
      img.src = src;
    }
    return photos[src];
  };
  function layout() {
    const W = stage.clientWidth, H = stage.clientHeight;
    if (!W || !H) return;
    const { cols, rows, open: o, src, phone = false } = fitTrain(W, H);
    root.classList.toggle('winx-phone', phone);
    const ow = o.r - o.l, oh = o.b - o.t, ox = o.l + ow / 2, oy = o.t + oh / 2;
    const set = (n, v) => stage.style.setProperty(n, v);
    set('--wl', `${o.l}px`); set('--wt', `${o.t}px`); set('--ww', `${ow}px`); set('--wh', `${oh}px`);
    // going through: the opening moves to the middle of the screen and grows past its edges
    set('--ox', `${ox}px`); set('--oy', `${oy}px`); set('--tx', `${W / 2 - ox}px`); set('--ty', `${H / 2 - oy}px`);
    set('--ds', (Math.max(W / ow, H / oh) * 1.06 - 1).toFixed(4));
    set('--below', `${H - o.b}px`);   // from the glass down to the foot of the screen

    const img = photo(src);
    if (!img.naturalWidth) return;
    const d = Math.min(2, devicePixelRatio || 1);
    canvas.width = Math.round(W * d); canvas.height = Math.round(H * d);
    const g = canvas.getContext('2d');
    const px = (v) => Math.round(v * d);   // whole device pixels, so neighbouring slices meet without a seam
    for (const [sx0, sx1, x0, x1] of cols) for (const [sy0, sy1, y0, y1] of rows) {
      if (px(x1) > px(x0) && px(y1) > px(y0)) g.drawImage(img, sx0, sy0, sx1 - sx0, sy1 - sy0, px(x0), px(y0), px(x1) - px(x0), px(y1) - px(y0));
    }
  }

  // nothing shows until the window is drawn (or has failed to load), so the bare video never flashes first
  let started = false;
  function start() {
    if (started) return;
    started = true;
    // everything is ready, but the loading screen goes first: the shell fills to 100%, and only then does the window appear
    const loaded = window.__boot ? window.__boot.finish() : Promise.resolve();
    // the opening titles (windowEnter.css) start once their typefaces are in, or after 1.5 s at the latest
    const faces = document.fonts ? Promise.all([document.fonts.load("italic 300 80px Fraunces"), document.fonts.load("500 60px Fraunces")]) : Promise.resolve();
    const typeReady = Promise.race([faces.catch(() => {}), new Promise((r) => setTimeout(r, 1500))]);
    loaded.then(() => { root.classList.remove('winx-wait'); document.documentElement.classList.add('booted'); });   // (fades the loading screen out)
    Promise.all([loaded, typeReady]).then(() => root.classList.add('winx-go'));
  }
  layout();
  if ('ResizeObserver' in window) new ResizeObserver(layout).observe(stage); else addEventListener('resize', layout);

  // Desktop only: the mouse shifts the viewpoint. The carriage moves against it and the beach beyond the glass with it, so
  // the two part in depth. This eases --lx / --ly (-1..1) after the pointer; windowEnter.css turns them into movement.
  const desktop = matchMedia('(min-width:900px) and (hover:hover) and (pointer:fine) and (prefers-reduced-motion:no-preference)');
  let lx = 0, ly = 0, wantX = 0, wantY = 0, raf = 0, then = 0;
  function follow(now) {
    const k = 1 - Math.pow(0.92, Math.max(0, Math.min(50, now - then)) / 16.7); then = now;
    lx += (wantX - lx) * k; ly += (wantY - ly) * k;
    const settled = Math.abs(wantX - lx) + Math.abs(wantY - ly) < 0.002;
    if (settled) { lx = wantX; ly = wantY; }
    stage.style.setProperty('--lx', lx.toFixed(3)); stage.style.setProperty('--ly', ly.toFixed(3));
    raf = settled ? 0 : requestAnimationFrame(follow);
  }
  function look(x, y) { wantX = x; wantY = y; if (!raf) { then = performance.now(); raf = requestAnimationFrame(follow); } }
  addEventListener('pointermove', (e) => {
    if (!desktop.matches || e.pointerType !== 'mouse' || root.classList.contains('tvx-ended')) return;
    look((e.clientX / innerWidth) * 2 - 1, (e.clientY / innerHeight) * 2 - 1);
  }, { passive: true });
  document.documentElement.addEventListener('pointerleave', () => look(0, 0));   // mouse off the page: settle back to centre

  return api;
}
