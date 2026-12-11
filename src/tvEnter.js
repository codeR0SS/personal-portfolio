import './tvEnter.css';
import { decorBack, decorFront } from './introDecor.js';

// Intro concept B, "enter the TV": a CRT-shaped screen on a dark navy page shows the intro clip's first frame, with
// "Hi, I am Rohit" and a short line about me. Scrolling moves you into the TV: the dark page around the screen shrinks
// away on every side until the beach video fills the whole viewport, and then the entry buttons come in.
// (Concept A, the framed photo, lives in still.js. main.js picks one: `introStyle` in content.js, or ?intro=camera|tv.)
//
// Structure: a tall scroll container (.tvx, ~280vh of track) with a sticky stage. In the stage the video is always full-viewport
// (object-fit: cover, never resized); a clip-path on its wrapper (.tvx-reveal) cuts it to the TV's shape and opens out to the
// full screen. The progress is written to --p on the stage; opacity and transforms are done in CSS from --p
// (tvEnter.css). Only the clip-path is built here, because the CRT outline (bowed edges) needs a path().
//
//   mountTvEnter(containerEl, data, onDone, { video })  same contract as mountStill:
//   - onDone(reason, { focusWasHere }) once: 'end' (scrolled through) | 'skip' | 'reduced' (reduced motion: final state at once)
//   - returns { skip(), finish(), resume() }; fires 'still:sound' ({ detail: { on } }) on the container when the clip's own sound starts/stops
//   - while it runs it puts `tvx-mode` on #intro, plus `tvx-end` once the video fills the screen (the entry buttons show then)

const esc = (t) => String(t ?? '').replace(/[&<>"]/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]));
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const easeInOut = (x) => 0.5 - 0.5 * Math.cos(Math.PI * clamp(x));      // ease-in-out (sine), applied to the raw scroll progress
const f = (n) => n.toFixed(2);
const MAX_END_ZOOM = 1.6;   // on wide-ish screens the video ends at most 1.6x its "whole frame" size
const POL_ZOOM = 1.4;   // phones (polaroid): how far the clip is pushed in inside the card's window. The sides are cropped; the centred title spans ~44% of the clip's width, so up to ~1.8 keeps it inside
const FRAME = new URLSearchParams(location.search).get('frame');   // portrait screens: a polaroid by default; ?frame=bleed shows the full-width clip on a continued beach instead
const EXT_SRC = '/intro-ext.webp';   // tall screens: the scene continued above and below the clip (see .tvx-amb)

// The CRT outline as a path in the stage's pixels: the box x0,y0 → x1,y1 with rounded corners (rx, ry) pulled in, and each edge
// bowed outwards (bt top/bottom, bs sides) so it just touches the box at its middle. With every size at 0 it is a plain rectangle.
function crtPath(x0, y0, x1, y1, rx, ry, bt, bs) {
  const k = 0.552, w = x1 - x0, h = y1 - y0, cx = rx - bs, cy = ry - bt;
  const X = (v) => f(x0 + v), Y = (v) => f(y0 + v), mh = (h - 2 * ry) * 0.3;
  return `path('M ${X(rx)} ${Y(bt)}`
    + ` C ${X(w * 0.3)} ${Y(-bt / 3)} ${X(w * 0.7)} ${Y(-bt / 3)} ${X(w - rx)} ${Y(bt)}`
    + ` C ${X(w - rx + k * cx)} ${Y(bt)} ${X(w - bs)} ${Y(ry - k * cy)} ${X(w - bs)} ${Y(ry)}`
    + ` C ${X(w + bs / 3)} ${Y(ry + mh)} ${X(w + bs / 3)} ${Y(h - ry - mh)} ${X(w - bs)} ${Y(h - ry)}`
    + ` C ${X(w - bs)} ${Y(h - ry + k * cy)} ${X(w - rx + k * cx)} ${Y(h - bt)} ${X(w - rx)} ${Y(h - bt)}`
    + ` C ${X(w * 0.7)} ${Y(h + bt / 3)} ${X(w * 0.3)} ${Y(h + bt / 3)} ${X(rx)} ${Y(h - bt)}`
    + ` C ${X(rx - k * cx)} ${Y(h - bt)} ${X(bs)} ${Y(h - ry + k * cy)} ${X(bs)} ${Y(h - ry)}`
    + ` C ${X(-bs / 3)} ${Y(h - ry - mh)} ${X(-bs / 3)} ${Y(ry + mh)} ${X(bs)} ${Y(ry)}`
    + ` C ${X(bs)} ${Y(ry - k * cy)} ${X(rx - k * cx)} ${Y(bt)} ${X(rx)} ${Y(bt)} Z')`;
}

export function mountTvEnter(containerEl, data, onDone = () => {}, opts = {}) {
  const ui = data.ui || {}, [pw, ph] = data.posterSize || [1280, 720];
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const intro = containerEl.closest('#intro') || containerEl;
  const root = document.createElement('section');
  root.className = 'tvx-root';
  root.setAttribute('aria-label', `${data.hello} ${data.title}`);
  root.innerHTML = `
    <div class="tvx">
      <div class="tvx-track">
        <div class="tvx-stage">
          <div class="tvx-bg" aria-hidden="true"><i class="tvx-perf t"></i><i class="tvx-perf b"></i></div>
          <div class="tvx-reveal">
            <div class="tvx-amb" aria-hidden="true"></div>
            <div class="tvx-pol" aria-hidden="true">${decorBack()}<div class="tvx-card"><i class="tvx-tape"></i><span class="tvx-cap">${esc(data.caption)}</span></div>${decorFront()}</div>
            <div class="tvx-scr" aria-hidden="true"><i class="tvx-glow"></i><i class="tvx-edge"></i><i class="tvx-leak"></i><i class="tvx-grain"></i></div>
          </div>
          <div class="tvx-frame">
            <div class="tvx-win">
              <div class="tvx-copy">
                <h1 class="tvx-h"><span class="tvx-hello">${esc(data.hello)}</span> <span class="tvx-title">${esc(data.title)}</span></h1>
                <p class="tvx-body">${String(data.body || '').split('\n').map((l) => `<span>${esc(l)}</span>`).join(' ')}</p>
              </div>
              <p class="tvx-cue" aria-hidden="true"><span class="tvx-mouse"><i class="tvx-wheel"></i><i class="tvx-dot"></i></span><span class="tvx-cue-t">${esc(ui.scroll)}</span></p>
            </div>
          </div>
          <div class="tvx-bar">
            <button class="tvx-snd" type="button" aria-pressed="false"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9.5h3.6L12 6v12l-4.4-3.5H4z" fill="currentColor"/><path class="w" d="M15.2 9.2a4 4 0 0 1 0 5.6M17.6 6.8a7.4 7.4 0 0 1 0 10.4" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/><path class="x" d="M15.5 9.5l5 5m0-5l-5 5" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/></svg><span>${esc(ui.soundOff)}</span></button>
            <button class="tvx-skip" type="button">${esc(ui.skip)}</button>
          </div>
        </div>
      </div>
    </div>`;
  containerEl.appendChild(root);

  const $ = (s) => root.querySelector(s);
  const scroller = $('.tvx'), track = $('.tvx-track'), stage = $('.tvx-stage'), reveal = $('.tvx-reveal'), win = $('.tvx-win'), scr = $('.tvx-scr');
  const skipBtn = $('.tvx-skip'), snd = $('.tvx-snd');
  intro.classList.add('tvx-mode');

  // The clip: muted, looped, inline, full-viewport inside the clipped wrapper (under the scrim).
  let video = opts.video;
  if (!video) { video = document.createElement('video'); video.poster = data.posterWebp || data.poster; }
  video.muted = true; video.loop = true; video.playsInline = true; video.setAttribute('playsinline', '');
  reveal.insertBefore(video, scr);

  let done = false, ended = false, soundOn = false, emitted = false, inView = true, pauseT = 0, armed = false;

  // ---- the TV window, measured from the (untransformed) .tvx-win box; the shape's sizes are fractions of it (CSS vars) ----
  let geo = null;
  function measure() {
    const s = stage.getBoundingClientRect(), r = win.getBoundingClientRect();
    if (!s.width || !r.width) return;
    const cs = getComputedStyle(win), v = (n, d) => parseFloat(cs.getPropertyValue(n)) || d;
    geo = {
      W: s.width, H: s.height, L: r.left - s.left, T: r.top - s.top, R: s.right - r.right, B: s.bottom - r.bottom,
      w: r.width, h: r.height,
      rx: v('--rx', 0.055) * r.width, ry: v('--ry', 0.095) * r.height, bt: v('--bt', 0.014) * r.height, bs: v('--bs', 0.007) * r.width,
    };
    // the screen's own layer (scrim behind the type, vignette) is laid out at the window's size; as the clip opens it
    // is stretched with a transform to the open area
    Object.assign(scr.style, { left: f(geo.L) + 'px', top: f(geo.T) + 'px', width: f(geo.w) + 'px', height: f(geo.h) + 'px' });
    // The video is laid out "contain" (the whole frame, centred) and scaled with a transform. In the TV it is scaled up to
    // cover the screen (x1.12 for a slight push-in). On a portrait screen (phones, tablets held upright) covering would
    // crop most of the frame's width, so it ends at "contain": the whole frame, edge to edge, so the clip's centred
    // "Out Of Office" title is never cut, and a picture of the same beach (intro-ext.webp) continues the scene above and
    // below it, the clip's top and bottom edges fading into that. On landscape screens it ends covering, as before.
    const ar = pw / ph, cW = Math.min(geo.W, geo.H * ar), cH = cW / ar;
    const portrait = geo.H > geo.W * 1.05;
    const cover = Math.max(geo.W / cW, geo.H / cH);
    // polaroid (the default on portrait): the clip ends inside a white-bordered photo laid on the sand, tilted a little and
    // lifted above the entry buttons. The whole frame still shows, so the title is never cut. Everything is in screen px.
    const polaroid = portrait && FRAME !== 'bleed';
    const frameW = Math.min(geo.W * 0.9, 540), pad = clamp(frameW * 0.04, 10, 20), pbot = clamp(frameW * 0.2, 54, 104);
    const end = polaroid ? (frameW - 2 * pad) / cW : Math.min(cover, portrait ? 1 : MAX_END_ZOOM);
    const picW = cW * end, picH = cH * end;                       // the window (the card's opening)
    const zoom = polaroid ? POL_ZOOM : 1, S = end * zoom;          // the clip's own end scale: it is clipped to the window, so zooming crops its sides
    // centre the card in the free space between the top bar (~64px) and the entry notes (they start ~285px above the bottom)
    const ty = polaroid ? (64 + Math.max(geo.H - 297, 64 + picH + pad + pbot)) / 2 - (pbot - pad) / 2 - geo.H / 2 : 0;
    stage.style.setProperty('--pw', f(picW) + 'px'); stage.style.setProperty('--ph', f(picH) + 'px');
    stage.style.setProperty('--pad', f(pad) + 'px'); stage.style.setProperty('--pbot', f(pbot) + 'px');
    stage.style.setProperty('--pty', f(ty) + 'px'); stage.style.setProperty('--rot', polaroid ? '-2deg' : '0deg');
    root.classList.toggle('tvx-pol-on', polaroid);
    stage.style.setProperty('--s0', (cover * 1.12).toFixed(4));
    stage.style.setProperty('--blur', (1.8 / (cover * 1.12)).toFixed(3) + 'px');   // ~1.8px on screen whatever the zoom (the blur is applied before the scale)
    stage.style.setProperty('--s1', S.toFixed(4));
    stage.style.setProperty('--cx', f(polaroid ? (geo.W - picW / S) / 2 : 0) + 'px'); stage.style.setProperty('--cy', f(polaroid ? (geo.H - picH / S) / 2 : 0) + 'px');   // the window in the clip's own (unscaled) pixels
    stage.style.setProperty('--band', f((geo.H - cH) / 2) + 'px');        // where the picture's top/bottom edges sit, unscaled
    stage.style.setProperty('--fade', f(cH * 0.17) + 'px');
    stage.style.setProperty('--gt', f(geo.T) + 'px');                     // the black above and below the TV, for the film's sprocket rows
    stage.style.setProperty('--gb', f(geo.B) + 'px');
    stage.style.setProperty('--gl', f(geo.L) + 'px');                     // and beside it (phones run the film vertically)
    stage.style.setProperty('--gr', f(geo.R) + 'px');
    root.classList.toggle('tvx-fit', !polaroid && end < cover - 0.01);
    if (!polaroid && end < cover - 0.01 && !measure.ext) { measure.ext = new Image(); measure.ext.src = EXT_SRC; }   // fetch the backdrop before the clip opens out
    lastClip = -1; paint(true);
  }

  // ---- progress: scroll position → raw (0..1) → smoothed (lerp ~0.12 a frame) → eased → --p ----
  const rawP = () => { const max = scroller.scrollHeight - scroller.clientHeight; return max > 0 ? clamp(scroller.scrollTop / max) : 1; };
  let target = reduce ? 1 : rawP(), sm = target, p = easeInOut(sm), raf = 0, lastT = 0, lastClip = -1;

  function paint(force) {
    stage.style.setProperty('--p', p.toFixed(4));
    root.classList.toggle('tvx-full', p >= 0.999);
    root.classList.toggle('tvx-clear', p >= 0.8);                       // the retro grade has faded out: drop the filter                    // fully open: no clip, no will-change
    root.classList.toggle('tvx-moving', p > 0.001 && p < 0.999);
    if (!done) {
      const atEnd = p >= 0.95;
      intro.classList.toggle('tvx-end', atEnd);
      if (atEnd && !ended) { ended = true; queueMicrotask(() => reach('end')); }
      syncPlay();
    }
    if (!geo || (!force && Math.abs(p - lastClip) < 0.0002)) return;
    lastClip = p;
    const tb = 1 - clamp(p / 0.85), lr = 1 - clamp(p / 0.9), rr = 1 - p;   // top/bottom close by .85, sides by .9, corners by 1
    const x0 = geo.L * lr, y0 = geo.T * tb, x1 = geo.W - geo.R * lr, y1 = geo.H - geo.B * tb;
    scr.style.transform = p > 0.0001 ? `translate(${f(x0 - geo.L)}px,${f(y0 - geo.T)}px) scale(${((x1 - x0) / geo.w).toFixed(4)},${((y1 - y0) / geo.h).toFixed(4)})` : '';
    reveal.style.clipPath = p >= 0.999 ? 'none' : crtPath(x0, y0, x1, y1, geo.rx * rr, geo.ry * rr, geo.bt * rr, geo.bs * rr);
  }
  function frame(now) {
    const dt = lastT ? Math.min(0.05, (now - lastT) / 1000) : 1 / 60; lastT = now;
    sm += (target - sm) * (1 - Math.pow(0.88, dt * 60));                // ≈ 0.12 per frame at 60 fps
    if (Math.abs(target - sm) < 0.0005) sm = target;
    p = easeInOut(sm); paint();
    if (sm !== target) raf = requestAnimationFrame(frame); else { raf = 0; lastT = 0; }
  }
  const kick = () => { if (!raf) raf = requestAnimationFrame(frame); };
  scroller.addEventListener('scroll', () => { if (done && ended) return; target = rawP(); kick(); }, { passive: true });

  function jumpToEnd() {                                                 // skip / reduced motion: the final state, no animation
    scroller.scrollTop = scroller.scrollHeight;
    cancelAnimationFrame(raf); raf = 0; target = sm = p = 1; paint(true);
  }

  measure();
  const ro = 'ResizeObserver' in window ? new ResizeObserver(measure) : null; ro?.observe(stage); ro?.observe(win);
  document.fonts?.ready.then(measure);

  // ---- the clip. At rest the screen holds its first frame (an empty beach; the clip's own "Out Of Office" title only comes in
  // ~4 s later, so it never sits behind "Hi, I am Rohit"). It starts once the headline has gone (p ≥ .5), loops while the stage
  // is in view, and goes back to the first frame when the visitor scrolls all the way back up. ----
  function syncPlay() {
    if (!armed || done) return;
    if (inView && p >= 0.5) { if (video.paused) video.play().catch(() => {}); }
    else if (!inView) video.pause();
    else if (p < 0.05 && !video.paused) { video.pause(); try { video.currentTime = 0; } catch { /* not seekable yet */ } }
  }
  const io = 'IntersectionObserver' in window ? new IntersectionObserver(([e]) => { inView = e.isIntersecting; syncPlay(); }) : null;
  requestAnimationFrame(() => requestAnimationFrame(() => {               // after the first paint: buffer it, then follow the scroll
    if (!video.getAttribute('src') && !video.currentSrc) { video.preload = 'auto'; video.src = data.video; }
    armed = true; io?.observe(track); syncPlay();
  }));

  // ---- the clip's own sound (separate from the page's ambient sound) ----
  const emit = (on) => { if (on === emitted) return; emitted = on; containerEl.dispatchEvent(new CustomEvent('still:sound', { detail: { on } })); };
  const syncSound = () => emit(soundOn && !video.paused && !video.ended && !done);
  function setSound(on) {
    soundOn = on; video.muted = !on;
    snd.setAttribute('aria-pressed', String(on)); snd.querySelector('span').textContent = on ? ui.soundOn : ui.soundOff;
    syncSound();
  }
  snd.addEventListener('click', () => setSound(!soundOn));
  ['play', 'playing', 'pause', 'ended'].forEach((t) => video.addEventListener(t, syncSound));

  // ---- reaching the end (scrolled through, skipped, or reduced motion): the entry buttons take over ----
  let reported = false;
  function reach(reason) {
    if (reported) return; reported = true;
    const a = document.activeElement, focusWasHere = root.contains(a) && a.matches(':focus-visible');   // a keyboard user was on Skip
    onDone(reason, { focusWasHere });
  }
  function skip() {
    if (done) return;
    jumpToEnd();
    reach('skip');
  }
  skipBtn.addEventListener('click', skip);

  // keys: the page itself is locked, so the scroll container is moved here (and Escape skips)
  function onKey(e) {
    if (done) return;
    if (e.key === 'Escape') { if (p < 0.95) { e.preventDefault(); skip(); } return; }
    if (e.target instanceof HTMLElement && e.target.closest('button,a,input,textarea,select') && (e.key === ' ' || e.key === 'Enter')) return;
    const page = scroller.clientHeight * 0.6, smooth = reduce ? 'auto' : 'smooth';
    const by = { ArrowDown: page, PageDown: page, ' ': page, ArrowUp: -page, PageUp: -page }[e.key];
    if (by) { e.preventDefault(); scroller.scrollBy({ top: by, behavior: smooth }); }
    else if (e.key === 'End') { e.preventDefault(); scroller.scrollTo({ top: scroller.scrollHeight, behavior: smooth }); }
    else if (e.key === 'Home') { e.preventDefault(); scroller.scrollTo({ top: 0, behavior: smooth }); }
  }
  addEventListener('keydown', onKey);

  if (reduce) { root.classList.add('tvx-rm'); jumpToEnd(); reach('reduced'); }   // reduced motion: straight to the full video + buttons

  return {
    skip,
    // The visitor has moved on (entered the beach / went back to work): freeze the scroll, silence the clip, retire the controls,
    // and stop decoding once the next clip has covered this one. (main.js plays it again if they come back to this page.)
    finish() {
      if (done) return;
      reach('skip'); done = true; ended = true;
      root.classList.add('tvx-ended'); setSound(false); removeEventListener('keydown', onKey);
      clearTimeout(pauseT); pauseT = setTimeout(() => { if (intro.classList.contains('go')) video.pause(); pauseT = 0; }, 2200);
    },
    // The visitor has scrolled back from the beach to this page (main.js backToIntro): it lands on the full video with the
    // entry buttons, and the scroll is live again, so scrolling up plays the transition back into the TV and "Hi, I am Rohit".
    resume() {
      if (!done) return;
      done = false; clearTimeout(pauseT); pauseT = 0;
      root.classList.remove('tvx-ended'); addEventListener('keydown', onKey);
      target = rawP(); kick(); paint(true); syncPlay();
    },
  };
}
