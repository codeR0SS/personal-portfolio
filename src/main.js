import './style.css';
import { createScene } from './scene.js';
import { render, renderNote, renderPostcard, renderCases, fillCase, updateClock } from './ui.js';
import * as audio from './audio.js';
import { createBottle } from './bottle.js';
import { createShells } from './shells.js';
import { createAI } from './ai.js';
import { createPeel } from './peel.js';
import { createDesk } from './desk.js';
import { createRemind } from './remind.js';
import { createContact } from './contact.js';

const $ = (id) => document.getElementById(id);
render();
renderNote();
const peel = createPeel(document.getElementById('note')); peel.set(1); // the note starts fully peeled away
renderPostcard();
renderCases();

const world = createScene($('bg'));
const shells = createShells($('shells'));
let Lt = 0, Ld = 0, lZeroAt = 0, At = 0, Ad = 0, Bt = 0, Bd = 0, Ct = 0, Cd = 0, Dt = 0, Dd = 0, contact = null, ai = null, desk = null, remind = null; // stage progress: AI newspaper (A) and desk (B) // AI-section scroll progress (target / smoothed)
const mouse = { x: 0, y: 0 };
window.addEventListener('pointermove', (e) => { mouse.x = (e.clientX / innerWidth) * 2 - 1; mouse.y = (e.clientY / innerHeight) * 2 - 1; });

let cur = 0, intro = 0, entered = false, last = performance.now(), t0 = last;
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const par = { x: 0, y: 0 };
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  if (!reduce) { // mouse parallax (see the end of style.css)
    par.x += (mouse.x - par.x) * Math.min(1, dt * 4); par.y += (mouse.y - par.y) * Math.min(1, dt * 4);
    const rs = document.documentElement.style; rs.setProperty('--px', par.x.toFixed(4)); rs.setProperty('--py', par.y.toFixed(4));
  }
  const max = Math.max(1, document.documentElement.scrollHeight - innerHeight);
  const target = Math.min(1, Math.max(0, scrollY / max));
  cur += (target - cur) * (reduce ? 1 : Math.min(1, dt * 3.2));
  if (entered && intro < 1) intro = Math.min(1, intro + dt * 0.45);
  world.update(cur, (now - t0) / 1000, dt, mouse, entered ? 1 - Math.pow(1 - intro, 3) : 0);
  updateClock(cur);
  Ld += (Lt - Ld) * Math.min(1, dt * 4.5); if (Lt > 0.001) lZeroAt = 0; else if (!lZeroAt) lZeroAt = performance.now();
  Ad += (At - Ad) * Math.min(1, dt * 4.5); Bd += (Bt - Bd) * Math.min(1, dt * 4.5); ai?.update(Ad, Bd); Cd += (Ct - Cd) * Math.min(1, dt * 4.5); desk?.update(Bd, Cd); Dd += (Dt - Dd) * Math.min(1, dt * 4.5); remind?.update(Cd, Dd); contact?.update(Dd); layoutWorld();
  Nd += (Nt - Nd) * (reduce ? 1 : Math.min(1, dt * 5)); applyNote(Nd);
  sandUI(shells.progress());
  if (cur > 0.8) audio.setNight((cur - 0.8) / 0.2);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// ── intro: plays /intro.mp4 if you add one, else a generated sunrise ──
const video = $('introVideo');
let ready = { scene: false, fonts: false, min: false, video: true };
// The generated sunrise is only a fallback; it never shows while a video is present.
function showFallback() { video.hidden = true; $('introFallback').hidden = false; }
async function probeVideo() {
  try {
    const r = await fetch('/intro.mp4', { method: 'HEAD' });
    if (r.ok && (r.headers.get('content-type') || '').startsWith('video')) {
      video.src = '/intro.mp4';
      ready.video = false;
      video.addEventListener('timeupdate', () => { if (video.duration && video.duration - video.currentTime <= 2) { ready.video = true; check(); } });
      video.addEventListener('ended', () => { ready.video = true; check(); });
      video.addEventListener('error', () => { ready.video = true; showFallback(); check(); });
      video.play().catch(() => { ready.video = true; check(); });
    } else showFallback();
  } catch { showFallback(); }
}
probeVideo();

document.fonts.ready.then(() => { ready.fonts = true; check(); });
setTimeout(() => { ready.min = true; check(); }, 3400);
requestAnimationFrame(() => requestAnimationFrame(() => { ready.scene = true; check(); }));
const isDone = () => Object.values(ready).every(Boolean);
function check() { if (isDone()) { $('enter').disabled = false; $('enter').classList.add('ready'); $('introMute').classList.add('ready'); } }
let introMuted = false; audio.arm();
$('introMute').addEventListener('click', () => {
  introMuted = !introMuted; const b = $('introMute'); audio.toggle(!introMuted);
  b.setAttribute('aria-pressed', introMuted); b.setAttribute('aria-label', introMuted ? 'Sound off. Click to turn on' : 'Sound on. Click to mute'); b.title = introMuted ? 'Sound off' : 'Sound on';
});

// Click → intro crossfades into the drone-rise clip. Near the clip's end the frame dims/blurs and the
// About-me paper note arrives over it. The page stays locked; the visitor's first scroll gesture lifts
// the note and dissolves the clip into the live hero scene.
const tv = $('transitionVideo');
let leaving = false, noteShown = false;
function reveal() {
  if (entered) return; entered = true;
  const intro = $('intro');
  intro.classList.add('finish', 'gone');
  document.body.classList.remove('locked');
  setTimeout(() => { video.pause(); tv.pause(); intro.remove(); }, 2000);
}

// ── About-me note: a scroll-driven timeline Nt (0..1). Down: the blur fades in first, then the page peels in on further
//    scroll; keep scrolling and the page peels away first, and only then does the blur lift to reveal the sand page.
//    Scrolling back up plays it in reverse. ──
const noteEl = $('note'), nveil = $('nveil'), B = document.body;
const DOWN_KEYS = [' ', 'ArrowDown', 'PageDown', 'Enter'], UP_KEYS = ['ArrowUp', 'PageUp'];
const EV = ['wheel', 'touchstart', 'touchmove', 'keydown'];
// the message bottle: clicking it pops the cork, the scroll slides out and becomes the About-me page (the page peels in while that plays)
const bottle = createBottle({
  instant: reduce,
  getTarget: () => { const n = $('note'), h = n.offsetHeight, w = n.offsetWidth; return { x: (innerWidth - w) / 2 + 0.4 * h * 0.23 - 4, y: innerHeight / 2, h }; },
  onProgress: (s) => { if (s > 0.8) { const e = (s - 0.8) / 0.2, ee = e * e * (3 - 2 * e); Nt = Math.max(Nt, NOTE.blurIn + (0.5 - NOTE.blurIn) * ee); } },
  onOpened: () => { lastN = -1; },
  onClosed: () => { lastN = -1; },
});
let Nt = 0, Nd = 0, lastN = -1, noteStarted = false, touchY = 0;
const NOTE = { blurIn: 0.15, pageIn: [0.15, 0.45], pageOut: [0.65, 0.85], blurOut: [0.85, 1.0], sand: 0.8 };
function applyNote(N) {
  if (Math.abs(N - lastN) < 0.0003) return; lastN = N;
  const ss = (x) => { x = Math.min(1, Math.max(0, x)); return x * x * (3 - 2 * x); };
  const blur = ss(N / NOTE.blurIn) * (1 - ss((N - NOTE.blurOut[0]) / (NOTE.blurOut[1] - NOTE.blurOut[0])));
  const pin = ss((N - NOTE.pageIn[0]) / (NOTE.pageIn[1] - NOTE.pageIn[0])), pout = ss((N - NOTE.pageOut[0]) / (NOTE.pageOut[1] - NOTE.pageOut[0]));
  nveil.style.opacity = blur.toFixed(3);
  bottle.setVisible(ss((N - 0.03) / 0.1) * (1 - ss((N - 0.28) / 0.12)));                                  // the bottle floats on the blur until the page takes over
  nveil.style.setProperty('--hint', (ss((N - 0.05) / 0.08) * (1 - ss((N - 0.17) / 0.05))).toFixed(3)); // "scroll" cue while only the blur is showing
  peel.set(1 - pin * (1 - pout), pout);                                                                      // 1 = peeled away, 0 = flat page
  const sandOn = N > NOTE.sand;                                                                        // the sand page appears under the lifting blur
  if (sandOn && !B.classList.contains('sand-on')) { B.classList.add('sand-on'); shells.show(); }
  else if (!sandOn) B.classList.remove('sand-on');
}

function startNote() {
  if (noteStarted) return; noteStarted = true;
  Nt = NOTE.blurIn;                                                                                    // the blur arrives on its own as the clip ends
  EV.forEach((t) => addEventListener(t, onScrub, { passive: true }));
}

// Sand page: scrolling scrubs a 0..1 "spread" value (heap → ring, postcard revealed).
const clamp01 = (x) => Math.min(1, Math.max(0, x)), easeOut = (x) => 1 - Math.pow(1 - x, 3);
let lastP = -1; const pcEls = [...document.querySelectorAll('#postcard [data-a]')];
function sandUI(P) {
  if (Math.abs(P - lastP) < 0.0005) return; lastP = P;
  $('postcard').classList.toggle('live', P > 0.9 && At < 0.02);
  pcEls.forEach((el) => el.style.setProperty('--t', easeOut(clamp01((P - +el.dataset.a) / 0.4)).toFixed(4)));
}
function onScrub(e) {
  if (e.type === 'touchstart') { touchY = e.touches[0].clientY; return; }
  if (B.classList.contains('cs-on') || B.classList.contains('lab-on') || remind?.busy()) return;
  let d = 0;
  if (e.type === 'wheel') d = e.deltaY / 1500;
  else if (e.type === 'touchmove') { d = (touchY - e.touches[0].clientY) / 700; touchY = e.touches[0].clientY; }
  else if (e.type === 'keydown') {
    if (e.key === 'End') { bottle.forceOpened(); Nt = 1; Lt = 1; shells.setTarget(1); At = 1; Bt = 1; Ct = 1; Dt = 1; return; }
    if (e.key === 'Home') { bottle.reset(); Lt = 0; Dt = 0; Ct = 0; Bt = 0; At = 0; shells.setTarget(0); Nt = NOTE.blurIn; return; }
    d = DOWN_KEYS.includes(e.key) ? 0.2 : UP_KEYS.includes(e.key) ? -0.2 : 0;
  }
  if (!d) return;
  if (bottle.busy()) return;                                                                            // the bottle is opening: let it finish
  if (bottle.isOpen() && d < 0 && Lt <= 0.001 && Nt <= NOTE.blurIn + 0.004) { if (Nd <= NOTE.blurIn + 0.02) bottle.close(); return; }   // pulled back past the page: the scroll returns to the bottle
  if (!bottle.isOpen() && Lt <= 0.001 && Nt < NOTE.pageIn[0] + 0.02) {                                  // the sealed bottle
    if (d > 0.005) { if (Nt < NOTE.blurIn - 0.002) Nt = Math.min(NOTE.blurIn, Nt + d * 0.7); else bottle.open(); }   // scrolling down also opens it
    else if (d < -0.005) { Nt = Math.max(0, Nt + d * 0.7); if (Nt <= 0.001) backToIntro(); }          // ...and scrolling up leaves it, back to the first video page
    return;
  }
  const k = (v) => Math.min(1, Math.max(0, v));
  if (Nt < 0.999) Nt = k(Nt + d * 0.7);                                                                // the About-me note
  else if (d < 0 && Lt <= 0.001 && lZeroAt && performance.now() - lZeroAt > 350) Nt = k(Nt + d * 0.7);  // back up into the note
  else if (Lt < 0.999 || (d < 0 && shells.target() <= 0.001 && At <= 0.001)) Lt = k(Lt + d * 0.9);      // land on the plain sand page first
  else if (Ct >= 0.999 && (d > 0 || Dt > 0.001)) Dt = k(Dt + d * 0.9);                                // contact booklet
  else if (Bt >= 0.999 && (d > 0 || Ct > 0.001)) Ct = k(Ct + d * 0.9);                                // the buried reminder
  else if (At >= 0.999 && (d > 0 || Bt > 0.001)) Bt = k(Bt + d * 0.9);                                // desk with the paper artifacts
  else if (shells.target() >= 0.999 && (d > 0 || At > 0.001)) At = k(At + d * 0.9);                   // AI newspaper
  else shells.setTarget(shells.target() + d);                                                          // shells spread
}
function backToIntro() {                                    // the very first page again: the "Out Of Office" clip and the Enter button
  if (!leaving) return;
  EV.forEach((t) => removeEventListener(t, onScrub));
  noteStarted = false; leaving = false; Nt = 0;
  $('intro').classList.remove('go');
  try { tv.pause(); tv.currentTime = 0; } catch { /* clip not ready */ }
  try { video.currentTime = 0; video.play().catch(() => {}); } catch { /* fallback scene */ }
}
function enter() {
  if (leaving || entered) return; leaving = true;
  if (!introMuted && !audio.isOn()) audio.toggle(true);
  if (reduce || tv.error || tv.readyState < 2) return startNote();
  $('intro').classList.add('go');
  tv.play().catch(() => startNote());
  tv.addEventListener('timeupdate', () => { if (tv.duration && tv.duration - tv.currentTime <= 3) startNote(); });
  tv.addEventListener("ended", () => startNote());
  tv.addEventListener("error", () => startNote());
}
$('enter').addEventListener('click', enter);
$('sound').addEventListener('click', () => audio.toggle());

// ── case-study popup: click a polaroid → background dims/blurs (same veil as the note) → frosted window ──
const csEl = $('cs'); let csIdx = 0, csFrom = null, csKind = 'works';
function openCase(i, from, kind) {
  if (kind) csKind = kind;
  const total = csKind === 'lab' ? 4 : 3;
  csIdx = (i + total) % total; if (from) csFrom = from;
  fillCase(csIdx, csKind);
  csEl.setAttribute('aria-hidden', 'false'); B.classList.add('cs-on');
  setTimeout(() => csEl.querySelector('.cs-btn')?.focus({ preventScroll: true }), 350);
}
function closeCase() {
  if (!B.classList.contains('cs-on')) return;
  B.classList.remove('cs-on'); csEl.setAttribute('aria-hidden', 'true');
  csFrom?.focus?.({ preventScroll: true });
}
document.querySelectorAll('#postcard .pola').forEach((p) => {
  p.addEventListener('click', () => { if ($('postcard').classList.contains('live')) openCase(+p.dataset.i, p, 'works'); });
  p.addEventListener('keydown', (e) => { if ((e.key === 'Enter' || e.key === ' ') && $('postcard').classList.contains('live')) { e.preventDefault(); openCase(+p.dataset.i, p, 'works'); } });
});
csEl.addEventListener('click', (e) => {
  if (e.target === csEl) return closeCase(); // click outside the window
  const b = e.target.closest('[data-act]'); if (!b) return;
  const a = b.dataset.act;
  if (a === 'close') closeCase(); else if (a === 'prev') openCase(csIdx - 1); else if (a === 'next') openCase(csIdx + 1);
});
addEventListener('keydown', (e) => {
  if (!B.classList.contains('cs-on')) return;
  if (e.key === 'Escape') closeCase(); else if (e.key === 'ArrowLeft') openCase(csIdx - 1); else if (e.key === 'ArrowRight') openCase(csIdx + 1);
});

ai = createAI({ onOpen: (i, el) => openCase(i, el, 'lab') });
desk = createDesk();
remind = createRemind();
contact = createContact();

// ── one continuous sand world: sections sit one screen apart and the whole thing pans as you scroll, so earlier
//    artifacts stay where they are (and slide back in when you scroll up) instead of fading away ──
const WORLD = [
  null,                                                  // landing: plain sand right after the About note
  ['sand', 'postcard', 'shells'].map($),                 // 0  case study page
  null,                                                  // 1  sand spacer
  $('ai'),                                               // 2  AI newspaper
  null,                                                  // 3  sand spacer
  $('desk'),                                             // 4  desk
  null,                                                  // 5  sand spacer
  $('remind'),                                           // 6  buried reminder
  null,                                                  // 7  sand spacer
  $('contact'),                                          // 8  contact booklet
];
const SPACERS = [...document.querySelectorAll('.sand-spacer')];
let sp = 0; WORLD.forEach((w, i) => { if (!w) WORLD[i] = SPACERS[sp++]; });
const sstep = (x) => { x = Math.min(1, Math.max(0, x)); return x * x * (3 - 2 * x); };
function layoutWorld() {
  // camera position in screens: each handoff crosses a plain sand page first, then arrives at the next section
  const cam = sstep(Ld) + 2 * (sstep(Ad / 0.45) + sstep(Bd / 0.4) + sstep(Cd / 0.45) + sstep(Dd / 0.45));
  WORLD.forEach((w, i) => {
    const y = i - cam, els = Array.isArray(w) ? w : [w];
    els.forEach((el) => { el.style.transform = `translate3d(0,${(y * 100).toFixed(3)}vh,0)`; el.style.visibility = Math.abs(y) >= 1 ? 'hidden' : 'visible'; });
  });
}
