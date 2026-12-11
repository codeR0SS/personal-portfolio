import './style.css';
import { render, renderNote, renderPostcard, renderCases, fillCase, updateClock } from './ui.js';
import * as audio from './audio.js';
import { createBottle } from './bottle.js';
import { createShells } from './shells.js';
import { createAI } from './ai.js';
import { createPeel } from './peel.js';
import { createDesk } from './desk.js';
import { createRemind } from './remind.js';
import { createContact } from './contact.js';
import { content } from './content.js';
import { createSideNav } from './sidenav.js';
import { createBeachStatus } from './beachStatus.js';
import { createMusicPlayer } from './musicPlayer.js';
import { createOffice } from './office.js';
import { createBreakStop } from './breakStop.js';
import { mountStill } from './still.js';
import { mountTvEnter } from './tvEnter.js';
import { mountWindowEnter } from './windowEnter.js';
import { stillScreen, introTv, introStyle } from './content.js';

const $ = (id) => document.getElementById(id);
render();
renderNote();
const peel = createPeel(document.getElementById('note')); peel.set(1); // the note starts fully peeled away
renderPostcard();
renderCases();

const HERO = false;                                           // the old hero scene is deliberately not shown: skip its WebGL cost
let world = { update() {} };
if (HERO) import('./scene.js').then((mod) => { world = mod.createScene($('bg')); });
const shells = createShells($('shells'));
let Lt = 0, Ld = 0, lZeroAt = 0, At = 0, Ad = 0, Gt = 0, Gd = 0, Bt = 0, Bd = 0, Ct = 0, Cd = 0, Dt = 0, Dd = 0, Et = 0, Ed = 0, contact = null, ai = null, desk = null, remind = null, game = null; // stage progress: AI newspaper (A) and desk (B) // AI-section scroll progress (target / smoothed)
const mouse = { x: 0, y: 0 };
window.addEventListener('pointermove', (e) => { if (e.pointerType === 'touch') return; mouse.x = (e.clientX / innerWidth) * 2 - 1; mouse.y = (e.clientY / innerHeight) * 2 - 1; });   // a swiping finger must not drag the parallax (restyling every layer each frame)
const touch = matchMedia('(pointer: coarse)').matches;
const FOLLOW = touch ? 9 : 4.5;                                 // how fast the pages catch up with the input: tighter under a finger

let lastCur = -1, cur = 0, intro = 0, entered = false, last = performance.now(), t0 = last;
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const par = { x: 0, y: 0 };
let parLastX = '', parLastY = '', parDirty = true;
const parEls = [];                                              // filled once the layers exist (see layoutWorld)
function frame(now) {
  const dt = Math.max(0, Math.min(0.05, (now - last) / 1000)); last = now;   // the first frame's timestamp can predate `last`: never step backwards
  if (!reduce) {                                                  // mouse parallax: only the layers on screen, only while it is still moving
    par.x += (mouse.x - par.x) * Math.min(1, dt * 4); par.y += (mouse.y - par.y) * Math.min(1, dt * 4);
    const px = par.x.toFixed(4), py = par.y.toFixed(4);
    for (const el of parEls) {                                    // ~14 cheap string compares; the style is only written when the value changed
      if (el.style.visibility === 'hidden' || (el.id === 'intro' && document.body.classList.contains('sand-on'))) continue;
      if (el._px === px && el._py === py) continue;
      el._px = px; el._py = py; el.style.setProperty('--px', px); el.style.setProperty('--py', py);
    }
  }
  if (!document.body.classList.contains('locked')) {
    const max = Math.max(1, document.documentElement.scrollHeight - innerHeight);
    const target = Math.min(1, Math.max(0, scrollY / max));
    cur += (target - cur) * (reduce ? 1 : Math.min(1, dt * 3.2));
  }
  if (entered && intro < 1) intro = Math.min(1, intro + dt * 0.45);
  world.update(cur, (now - t0) / 1000, dt, mouse, entered ? 1 - Math.pow(1 - intro, 3) : 0);
  if (cur !== lastCur) { lastCur = cur; updateClock(cur); }
  Ld += (Lt - Ld) * Math.min(1, dt * FOLLOW); if (Lt > 0.001) lZeroAt = 0; else if (!lZeroAt) lZeroAt = performance.now();
  Ad += (At - Ad) * Math.min(1, dt * FOLLOW); Gd += (Gt - Gd) * Math.min(1, dt * FOLLOW); Bd += (Bt - Bd) * Math.min(1, dt * FOLLOW); ai?.update(Ad, Gd); Cd += (Ct - Cd) * Math.min(1, dt * FOLLOW); desk?.update(Bd, Cd); Dd += (Dt - Dd) * Math.min(1, dt * FOLLOW); Ed += (Et - Ed) * Math.min(1, dt * FOLLOW); remind?.update(Cd, Dd); contact?.update(Dd); layoutWorld();
  Nd += (Nt - Nd) * (reduce ? 1 : Math.min(1, dt * (touch ? 9 : 5))); applyNote(Nd); footerUpdate(); dhStep(dt); updateNav();
  sandUI(shells.progress());
  if (cur > 0.8) audio.setNight((cur - 0.8) / 0.2);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// ── intro: plays /intro.mp4 if you add one, else a generated sunrise ──
const video = $('introVideo');
let ready = { scene: false, fonts: false, min: false, video: false };
// Load the two big clips one after the other (intro first, then the drone clip) and only start/show the intro once it can play
// through, so a refresh never shows half-decoded frames or stutters while both fight for bandwidth.
const tvEl = $('transitionVideo'), lv = $('loopVideo');
if (matchMedia('(max-width:759px)').matches) { tvEl.src = '/transition-m.mp4'; lv.src = '/loop-m.mp4'; }   // phones: the 720p copies (nothing is fetched before they are played)
setTimeout(() => document.documentElement.classList.add('booted'), 10000);   // the spinner never outstays the intro, whatever happens
let loopOn = false;
// After the drone clip, the calm-waves clip takes over and repeats forever behind the blur and the message bottle.
function startLoop() {
  if (loopOn) return; loopOn = true;
  lv.play().then(() => { if (loopOn) $('intro').classList.add('loop'); }).catch(() => { loopOn = false; });
}
function stopLoop() { loopOn = false; $('intro').classList.remove('loop'); try { lv.pause(); lv.currentTime = 0; } catch { /* not loaded */ } }
function loadTransition() {
  if (loadTransition.done) return; loadTransition.done = true;
  tvEl.addEventListener('canplaythrough', () => { ready.tv = true; check(); }, { once: true });
  tvEl.addEventListener('error', () => { ready.tv = true; check(); }, { once: true });
  setTimeout(() => { ready.tv = true; check(); }, 30000);
  tvEl.addEventListener('canplaythrough', () => { lv.preload = 'auto'; lv.load(); }, { once: true });   // the loop clip follows the drone clip
  tvEl.preload = 'auto'; tvEl.load();
  // the sand and chair photos are only needed after the intro: fetch them quietly once the clips are on their way
  setTimeout(() => ['/sand-tile.webp', '/ai-chair.webp', '/ai-shadow.webp', '/office-night.webp', '/office-day.webp', '/bottle-body.webp', '/bottle-scroll.webp', '/bottle-cork.webp', '/bottle-twine.webp'].forEach((u) => { const i = new Image(); i.decoding = 'async'; i.src = u; }), 1500);
}
// ── intro screen (the train window: windowEnter.js; also camera: still.js, TV: tvEnter.js) comes first and leads into the intro clip. The entry buttons are
//    enabled 4 s after the clip starts and reach full strength when the intro calls back (clip ended / skipped / scrolled
//    through the TV; the TV shows them only once its video fills the screen). ──
let entryTimer = 0;
video.addEventListener('canplaythrough', loadTransition, { once: true });       // the drone clip follows once the intro is buffered
video.addEventListener('error', loadTransition, { once: true });
video.addEventListener('playing', () => {
  video.classList.add('on'); loadTransition();
  if (!entryTimer) entryTimer = setTimeout(() => { ready.video = true; check(); }, 4000);
}, { once: true });
// The intro concepts share this contract; ?intro=train|tv|camera in the URL overrides `introStyle` (content.js) for comparing them.
const introPick = new URLSearchParams(location.search).get('intro') || introStyle;
const mountIntro = introPick === 'camera' ? (el, done, o) => mountStill(el, stillScreen, done, o)
  : introPick === 'tv' ? (el, done, o) => mountTvEnter(el, introTv, done, o)
  : (el, done, o) => mountWindowEnter(el, introTv, done, o);
const still = mountIntro($('still'), (reason, { focusWasHere } = {}) => {
  ready.video = ready.min = ready.fonts = ready.scene = true; check();
  $('intro').classList.add('i-end');
  if (focusWasHere) {                                                // keyboard users land on the first entry button (it can only take
    let n = 0; const tryFocus = () => { $('enter').focus({ preventScroll: true }); if (document.activeElement !== $('enter') && ++n < 40) requestAnimationFrame(tryFocus); };
    requestAnimationFrame(tryFocus);                                  // focus once its fade-in has made it visible)
  }
}, { video });
if (introPick !== 'train') document.documentElement.classList.add('booted');
$('still').addEventListener('still:sound', (e) => audio.duck(e.detail.on));      // the clip's own sound steps the waves aside

document.fonts.ready.then(() => { ready.fonts = true; check(); });
setTimeout(() => { ready.min = true; check(); }, 3400);
requestAnimationFrame(() => requestAnimationFrame(() => { ready.scene = true; check(); }));
const isDone = () => Object.values(ready).every(Boolean);
function check() { if (isDone()) { for (const id of ['enter', 'backWork']) { $(id).disabled = false; $(id).classList.add('ready'); } $('introMute').classList.add('ready'); } }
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
  setTimeout(() => { video.pause(); tv.pause(); lv.pause(); intro.remove(); }, 2000);
}

// ── About-me note: a scroll-driven timeline Nt (0..1). Down: the blur fades in first, then the page peels in on further
//    scroll; keep scrolling and the page peels away first, and only then does the blur lift to reveal the sand page.
//    Scrolling back up plays it in reverse. ──
const noteEl = $('note'), nveil = $('nveil'), B = document.body;
const DOWN_KEYS = [' ', 'ArrowDown', 'PageDown', 'Enter'], UP_KEYS = ['ArrowUp', 'PageUp'];
const EV = ['wheel', 'touchstart', 'touchmove', 'touchend', 'touchcancel', 'keydown'];
// the message bottle: clicking it pops the cork, the scroll slides out and becomes the About-me page (the page peels in while that plays)
const bottle = createBottle({
  instant: reduce,
  getTarget: () => { const n = $('note'), h = n.offsetHeight, w = n.offsetWidth; return { x: (innerWidth - w) / 2 + 0.4 * h * 0.23 - 4, y: innerHeight / 2, h }; },
  onProgress: (s) => { if (s > 0.8) { const e = (s - 0.8) / 0.2, ee = e * e * (3 - 2 * e); Nt = Math.max(Nt, NOTE.blurIn + (0.5 - NOTE.blurIn) * ee); } },
  onOpened: () => { lastN = -1; },
  onClosed: () => { lastN = -1; },
});
let Nt = 0, Nd = 0, lastN = -1, noteStarted = false, touchY = 0;
const NOTE = { blurIn: 0.15, pageIn: [0.15, 0.45], pageOut: [0.62, 0.95], blurOut: [1.25, 1.3], sand: 1.27, end: 1.6 }   // 0.95-1.0: the blur holds on its own; 1.0-1.6: the clouds close in, the sand swaps in under them, they retract;
function applyNote(N) {
  if (Math.abs(N - lastN) < 0.0003) return; lastN = N;
  const ss = (x) => { x = Math.min(1, Math.max(0, x)); return x * x * (3 - 2 * x); };
  const blur = ss(N / NOTE.blurIn) * (1 - ss((N - NOTE.blurOut[0]) / (NOTE.blurOut[1] - NOTE.blurOut[0])));
  const pin = ss((N - NOTE.pageIn[0]) / (NOTE.pageIn[1] - NOTE.pageIn[0])), pout = ss((N - NOTE.pageOut[0]) / (NOTE.pageOut[1] - NOTE.pageOut[0]));
  nveil.style.opacity = blur.toFixed(3); nveil.style.visibility = blur < 0.004 ? 'hidden' : 'visible';
  bottle.setVisible(ss((N - 0.03) / 0.1) * (1 - ss((N - 0.28) / 0.12)));                                  // the bottle floats on the blur until the page takes over
  nveil.style.setProperty('--hint', (ss((N - 0.05) / 0.08) * (1 - ss((N - 0.17) / 0.05))).toFixed(3)); // "scroll" cue while only the blur is showing
  peel.set(1 - pin * (1 - pout), pout);                                                                      // 1 = peeled away, 0 = flat page
  const sandOn = N > NOTE.sand;                                                                        // the sand page appears under the lifting blur
  if (sandOn && !B.classList.contains('sand-on')) { B.classList.add('sand-on'); shells.show(); lv.pause(); }      // the sand covers the clips: stop decoding
  else if (!sandOn && B.classList.contains('sand-on')) { B.classList.remove('sand-on'); if (loopOn) lv.play().catch(() => {}); }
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
// Touch: a stage takes about half a screen of finger travel, and a flick keeps gliding after the finger lifts, slowing down.
const blocked = () => hopping || game?.playing() || office?.isOpen() || B.classList.contains('cs-on') || B.classList.contains('lab-on') || remind?.busy();
const GLIDE_MAX = 0.003;                                   // fastest glide, in stages per ms (a whole glide is at most ~0.6 of a stage)
let glide = 0, touchT = 0, speed = 0;
function fling() {
  let v = Math.max(-GLIDE_MAX, Math.min(GLIDE_MAX, speed)), before = performance.now();
  const step = (now) => {
    const ms = Math.max(0, Math.min(40, now - before)); before = now;
    if (!noteStarted || !bottle.isOpen() || bottle.busy() || blocked()) return;      // never glide into the bottle or past a popup
    scrub(v * ms); v *= Math.pow(0.995, ms);
    if (Math.abs(v) > 0.0002) glide = requestAnimationFrame(step);
  };
  glide = requestAnimationFrame(step);
}
function onScrub(e) {
  if (e.type === 'touchend') { if (!reduce && e.timeStamp - touchT < 90 && Math.abs(speed) > 0.0006) fling(); speed = 0; return; }
  cancelAnimationFrame(glide);                              // any new input takes over from a glide
  if (e.type === 'touchstart' || e.type === 'touchcancel') { touchY = e.touches[0]?.clientY ?? touchY; touchT = e.timeStamp; speed = 0; return; }
  if (blocked()) { speed = 0; return; }                    // (a finger wiping the sand must not fling the page when it lifts)
  if (e.type === 'wheel') scrub(e.deltaY / 1500);
  else if (e.type === 'touchmove') {
    const y = e.touches[0].clientY, d = (touchY - y) / Math.max(380, Math.min(700, innerHeight * 0.55));
    speed = 0.3 * speed + 0.7 * d / Math.max(8, e.timeStamp - touchT);
    touchY = y; touchT = e.timeStamp;
    if (e.touches.length > 1) speed = 0; else scrub(d);
  } else if (e.type === 'keydown') {
    if (e.key === 'End') { bottle.forceOpened(); Nt = NOTE.end; Lt = 1; shells.setTarget(1); At = 1; Gt = 1; Bt = 1; Ct = 1; Dt = 1; Et = 1; return; }
    if (e.key === 'Home') { bottle.reset(); Lt = 0; Et = 0; Dt = 0; Ct = 0; Bt = 0; Gt = 0; At = 0; shells.setTarget(0); Nt = NOTE.blurIn; return; }
    if ((e.key === ' ' || e.key === 'Enter') && e.target instanceof HTMLElement && e.target.closest('button,a,input,textarea,select,[role="dialog"]')) return;   // that key is pressing the focused control
    scrub(DOWN_KEYS.includes(e.key) ? 0.2 : UP_KEYS.includes(e.key) ? -0.2 : 0);
  }
}
function scrub(d) {                                         // move the first unfinished stage by d (negative unwinds)
  if (!d) return;
  if (bottle.busy()) return;                                                                            // the bottle is opening: let it finish
  if (bottle.isOpen() && d < 0 && Lt <= 0.001 && Nt <= NOTE.blurIn + 0.004) { if (Nd <= NOTE.blurIn + 0.02) bottle.close(); return; }   // pulled back past the page: the scroll returns to the bottle
  if (!bottle.isOpen() && Lt <= 0.001 && Nt < NOTE.pageIn[0] + 0.02) {                                  // the sealed bottle
    if (d > 0.005) { if (Nt < NOTE.blurIn - 0.002) Nt = Math.min(NOTE.blurIn, Nt + d * 0.7); else bottle.open(); }   // scrolling down also opens it
    else if (d < -0.005) { Nt = Math.max(0, Nt + d * 0.7); if (Nt <= 0.001) backToIntro(); }          // ...and scrolling up leaves it, back to the first video page
    return;
  }
  const k = (v) => Math.min(1, Math.max(0, v));
  const nk = (v) => Math.min(NOTE.end, Math.max(0, v)), nm = Nt >= 1.0 ? 0.45 : Nt > 0.6 ? 0.4 : Nt > 0.5 ? 0.7 - (Nt - 0.5) * 3 : 0.7;   // slower through the page's peel-away (easing down from 0.5 to 0.6) and the cloud hand-off
  if (Nt < NOTE.end - 0.001) Nt = nk(Nt + d * nm);                                                      // the About-me note
  else if (d < 0 && Lt <= 0.001 && lZeroAt && performance.now() - lZeroAt > 350) Nt = nk(Nt + d * nm);  // back up into the note
  else if (Lt < 0.999 || (d < 0 && shells.target() <= 0.001 && At <= 0.001)) Lt = k(Lt + d * 0.9);      // land on the plain sand page first
  else if (Dt >= 0.999 && (d > 0 || Et > 0.001)) Et = k(Et + d * 0.4);                                // footer
  else if (Ct >= 0.999 && (d > 0 || Dt > 0.001)) Dt = k(Dt + d * 0.9);                                // contact booklet
  else if (Bt >= 0.999 && (d > 0 || Ct > 0.001)) Ct = k(Ct + d * 0.9);                                // the buried reminder
  else if (Gt >= 0.999 && (d > 0 || Bt > 0.001)) Bt = k(Bt + d * 0.9);                                // desk with the paper artifacts
  else if (At >= 0.999 && (d > 0 || Gt > 0.001)) Gt = k(Gt + d * 0.9);                                // the 60-second break (table tennis)
  else if (shells.target() >= 0.999 && (d > 0 || At > 0.001)) At = k(At + d * 0.7);                   // AI newspaper
  else shells.setTarget(shells.target() + d);                                                          // shells spread
}
function backToIntro() {                                    // the very first page again: the "Out Of Office" clip and the Enter button
  if (!leaving) return;
  EV.forEach((t) => removeEventListener(t, onScrub));
  noteStarted = false; leaving = false; Nt = 0;
  $('intro').classList.remove('go', 'skip');
  stopLoop();
  try { tv.pause(); tv.currentTime = 0; } catch { /* clip not ready */ }
  try { video.currentTime = 0; video.play().catch(() => {}); } catch { /* fallback scene */ }
  still.resume?.();                                          // the TV intro: scrolling up from here goes back into the TV
}
function enter() {
  if (leaving || entered) return; leaving = true;
  still.finish();                                                    // the clip's sound and the skip link retire
  if (!introMuted && !audio.isOn()) audio.toggle(true);
  if (reduce || tv.error || tv.readyState < 2) return startNote();
  $('intro').classList.add('go');
  tv.play().catch(() => startNote());
  tv.addEventListener('timeupdate', () => { if (tv.duration) { const left = tv.duration - tv.currentTime; if (left <= 3) startNote(); if (left <= 1.6) startLoop(); } });
  tv.addEventListener("ended", () => { startNote(); startLoop(); });
  tv.addEventListener("error", () => startNote());
}
$('enter').addEventListener('click', enter);
// "Back to work": skip the beach walk. The blur comes up over the clip, then the same cloud hand-off the About note ends with plays on
// its own; under the clouds the office desk takes the place of the sand page, and they retract onto it (see office.js: click the MacBook
// to open its desktop). Input is ignored meanwhile. "Back to the beach" hides the office and leaves you on the plain sand landing page.
let hopping = false;
const office = createOffice({
  openCase: (i, from, kind) => openCase(i, from, kind),
  onExit: () => { office.hide(); Lt = 0; Nt = NOTE.end; },
});
$('backWork').addEventListener('click', () => {
  still.finish();
  if (leaving || entered) return; leaving = true;
  if (!introMuted && !audio.isOn()) audio.toggle(true);
  $('intro').classList.add('skip');
  startNote(); startLoop();
  bottle.forceOpened();
  if (reduce) { Nt = Nd = NOTE.end; office.show(); return; }
  hopping = true; nveil.classList.add('soft');                        // the blur fades in rather than snapping on
  const from = 0.97, t0 = performance.now(), dur = 5400; let shown = false;   // 0.95-1.0 is the blur on its own, so no About page flashes by
  Nt = Nd = from;
  const step = (now) => {
    const u = Math.min(1, (now - t0) / dur), e = u * u * (3 - 2 * u) * 0.35 + u * 0.65;   // gentle ease, mostly even
    Nt = Nd = from + (NOTE.end - from) * e;
    if (!shown && Nt >= NOTE.sand + 0.02) { shown = true; office.show(); }              // the clouds are fully closed here
    if (u < 1) requestAnimationFrame(step); else { hopping = false; nveil.classList.remove('soft'); }
  };
  requestAnimationFrame(step);
});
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
  $('pingpong'),                                         // 4  the 60-second break (table tennis)
  null,                                                  // 5  sand spacer
  $('desk'),                                             // 6  desk
  null,                                                  // 7  sand spacer
  $('remind'),                                           // 8  buried reminder
  null,                                                  // 9  sand spacer
  $('contact'),                                          // 10 contact booklet
  null,                                                  // 11 the last sand page: the clouds roll in over it
];
const fv = $('footVideo'), footer = $('footer'), ftStrip = $('ftStrip'), clouds = $('clouds'), cl = [...clouds.children];
// Clouds (light) also close over the blurred beach as the About page leaves, hide the swap to the sand page, and retract to uncover it (kN).
// Footer: the contact page pans up to one more plain sand page; clouds roll in over it from the four corners and darken to night; they drift
// back out to the corners and uncover a screen of stars, then scrolling on pans down to the night beach clip, the sky fading into its top edge.
const CLOUD_DIR = [[-1, -1], [1, -1], [-1, 1], [1, 1]];            // tl, tr, bl, br
let ftKey = '';
function footerUpdate() {
  const a = sstep((Ed - 0.1) / 0.28), b = sstep((Ed - 0.56) / 0.26), kN = sstep((Nd - 1.0) / 0.3) * (1 - sstep((Nd - 1.34) / 0.26)), k = Math.max(a * (1 - b), kN), fo = sstep((Ed - 0.42) / 0.16), n = sstep((Ed - 0.28) / 0.36), p = sstep((Ed - 0.8) / 0.2);   // n: dusk to night; p: the page pans from the stars down to the beach clip
  if (Dd > 0.6 && fv.preload !== 'auto') { fv.preload = 'auto'; fv.load(); }                                // fetch the footer clip a little before it is needed
  const key = k.toFixed(4) + '|' + fo.toFixed(4) + '|' + n.toFixed(3) + '|' + p.toFixed(4); if (key === ftKey) return; ftKey = key;
  clouds.style.visibility = k > 0.002 ? 'visible' : 'hidden';
  clouds.style.filter = n < 0.004 ? '' : `brightness(${(1 - 0.74 * n).toFixed(3)}) sepia(${(0.6 * n).toFixed(3)}) hue-rotate(188deg) saturate(${(1 + 0.8 * n).toFixed(3)})`;   // the clouds darken and cool as the day turns to night
  if (k > 0.002) {
    const o = 1 - k, far = o * o * 0.6 + o * 0.4;                                                            // eased distance still to travel
    for (let i = 0; i < 4; i++) cl[i].style.transform = `translate3d(${(CLOUD_DIR[i][0] * far * 78).toFixed(2)}vw,${(CLOUD_DIR[i][1] * far * 78).toFixed(2)}vh,0) scale(${(1 + 0.18 * o).toFixed(3)})`;
    cl[4].style.opacity = sstep((k - 0.45) / 0.45).toFixed(3); cl[4].style.transform = `scale(${(0.92 + 0.12 * k).toFixed(3)})`;
  }
  ftStrip.style.transform = `translate3d(0,${(-p * 50).toFixed(3)}%,0)`; footer.style.opacity = fo.toFixed(3); footer.style.visibility = fo > 0.002 ? 'visible' : 'hidden';
  if (fo > 0.002) { if (fv.paused) fv.play().catch(() => {}); } else if (!fv.paused) fv.pause();           // the clip only plays while it is showing
}

// The "out of office" door card, hung in the middle of the footer once the footer has been scrolled to the end: it swings down on a
// damped pendulum (a time-based spring, so it settles smoothly however fast the visitor scrolled) and lifts away again when they scroll back.
const DH_PATH = 'M55 0H920A55 55 0 0 1 975 55V1860A55 55 0 0 1 920 1915H55A55 55 0 0 1 0 1860V685H501A217 217 0 1 0 287.4 430H0V55A55 55 0 0 1 55 0Z';
const dh = $('dh');
dh.innerHTML = `<svg class="dh-svg" viewBox="0 0 975 1915" preserveAspectRatio="none" aria-hidden="true"><defs>
  <pattern id="dhMetal" patternUnits="userSpaceOnUse" width="512" height="512"><image href="/metal.webp" width="512" height="512"/></pattern>
  <linearGradient id="dhShade" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".12"/><stop offset=".45" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".38"/></linearGradient>
  <linearGradient id="dhSheen" gradientUnits="userSpaceOnUse" x1="-300" y1="0" x2="1275" y2="1500"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset=".4" stop-color="#fff" stop-opacity="0"/><stop offset=".5" stop-color="#fff" stop-opacity=".2"/><stop offset=".6" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>
  <linearGradient id="dhRim" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".6"/><stop offset=".5" stop-color="#fff" stop-opacity=".08"/><stop offset="1" stop-color="#fff" stop-opacity=".32"/></linearGradient></defs>
  <path d="${DH_PATH}" fill="url(#dhMetal)"/><path d="${DH_PATH}" fill="url(#dhShade)"/><path id="dhSheenP" d="${DH_PATH}" fill="url(#dhSheen)"/>
  <path d="${DH_PATH}" fill="none" stroke="rgba(0,0,0,.5)" stroke-width="6"/><path d="${DH_PATH}" fill="none" stroke="url(#dhRim)" stroke-width="2.6"/></svg>
  <div class="dh-in">
    <p class="dh-logo">${content.name.toLowerCase()}<i>.</i></p>
    <h3 class="dh-h">Thank you for your time</h3>
    <p class="dh-p">It was a joy having you here. Come back and visit again whenever you like.</p>
    <nav class="dh-soc" aria-label="Find me online">
      <a href="${content.contact.social.linkedin}" target="_blank" rel="noopener noreferrer" aria-label="LinkedIn" title="LinkedIn"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20.45 20.45h-3.56v-5.57c0-1.33-.03-3.04-1.85-3.04-1.86 0-2.14 1.45-2.14 2.94v5.67H9.35V9h3.41v1.56h.05c.48-.9 1.64-1.85 3.37-1.85 3.6 0 4.27 2.37 4.27 5.45v6.29zM5.34 7.43a2.06 2.06 0 1 1 0-4.12 2.06 2.06 0 0 1 0 4.12zM7.12 20.45H3.56V9h3.56v11.45z"/></svg></a>
      <a href="mailto:${content.contact.email}" aria-label="Email (Gmail)" title="Email"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 5h2.2L12 10.2 18.8 5H21a1 1 0 0 1 1 1v12a1 1 0 0 1-1 1h-3v-8.2l-6 4.5-6-4.5V19H3a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1z"/></svg></a>
      <a href="${content.contact.social.x}" target="_blank" rel="noopener noreferrer" aria-label="X (Twitter)" title="X"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M18.9 2H22l-7.2 8.2L23 22h-6.6l-5.2-6.8L5.3 22H2.2l7.7-8.8L2 2h6.7l4.7 6.2L18.9 2zm-1.2 18h1.8L7.4 3.9H5.5L17.7 20z"/></svg></a>
    </nav>
    <a class="dh-mail" href="mailto:${content.contact.email}">${content.contact.email}</a>
    <p class="dh-oo"><span>Out of</span><span>Office</span></p>
  </div>`;
const dhSheen = dh.querySelector('#dhSheen');
let dhT = 0, dhLast = -1;
function dhRender(t) {
  const e = 1 - Math.pow(1 - t, 3), y = -(1 - e) * 130, th = 9 * Math.pow(1 - t, 1.4) * Math.cos(t * Math.PI * 3.4);   // drop, then a decaying swing about the knob
  dh.style.transform = `translate3d(-50%,calc(-50% + ${y.toFixed(2)}vh),0) rotate(${th.toFixed(2)}deg)`;
  dh.style.visibility = t > 0.001 ? 'visible' : 'hidden';
  dhSheen.setAttribute('gradientTransform', `translate(${(th * 50).toFixed(1)} 0)`);                                   // the light slides over the metal as it swings
}
function dhStep(dt) {
  const target = Ed > 0.995 ? 1 : 0;
  if (reduce) dhT = target; else dhT = target ? Math.min(1, dhT + dt / 2.1) : Math.max(0, dhT - dt / 0.8);
  if (dhT !== dhLast) { dhLast = dhT; dhRender(dhT); }
}
// ── dock: one entry per page, from the case studies to the contact page/footer; clicking jumps by setting every stage's target ──
const NAV = ['Case studies', 'AI lab', 'Break', 'Desk', 'Reminder', 'Contact'];
const sideNav = createSideNav(NAV, (k) => {
  if (B.classList.contains('cs-on') || B.classList.contains('lab-on') || bottle.busy()) return;
  const i = k + 1;                                              // pages are numbered 1..5 below (0 would be the About page, which the dock no longer lists)
  const sc = i >= 1 ? 1 : 0;
  Nt = i === 0 ? 0.5 : NOTE.end; Lt = sc; shells.setTarget(sc);
  At = i >= 3 ? 1 : i === 2 ? NOTE_AI : 0; Gt = i >= 4 ? 1 : i === 3 ? NOTE_G : 0; Bt = i >= 4 ? 1 : 0; Ct = i >= 5 ? 1 : 0; Dt = i >= 6 ? 1 : 0; Et = 0;
});
const player = createMusicPlayer();                           // the small music chip, right of the dock
const beach = createBeachStatus();                              // the small crowd / weather chip, shown with the dock
const NOTE_AI = 0.45;                                          // the AI page has arrived and the newspaper is resting on the chair
const NOTE_G = 0.45;                                           // the break page has arrived (the game's start card is showing)
let navKey = '';
function updateNav() {
  const cam = Number.isFinite(lastCam) ? lastCam : 0;
  const idx = Nd < NOTE.sand || cam < 0.5 ? -1 : Math.min(NAV.length - 1, Math.round((cam + 1) / 2) - 1);
  const visible = Nd > NOTE.sand + 0.03, dark = Ed > 0.56;        // shown once the sand pages begin; dark only over the night footer
  const key = idx + '|' + visible + '|' + dark; if (key === navKey) return; navKey = key;
  sideNav.set(idx, visible, dark); beach.show(visible, dark); player.show(visible, dark);
}
// the break stop (see breakStop.js). The keyboard skip link pans past it to the desk (the game's own exits only close the game, back to the sand).
function leaveGame(fromSkipLink) {
  if (Bt > 0.001) { if (fromSkipLink) $('desk').focus({ preventScroll: true }); return; }          // already past it: nothing to skip
  At = 1; Gt = 1; Bt = 1;                                                                          // pan on to the desk, fully laid out (as the dock does)
  if (fromSkipLink) setTimeout(() => $('desk').focus({ preventScroll: true }), 1100);              // the desk is only focusable once it has panned in
}
$('desk').tabIndex = -1;
game = createBreakStop({ el: $('pingpong'), skipLink: document.querySelector('.pp-skiplink'), onSkip: leaveGame });
const SPACERS = [...document.querySelectorAll('.sand-spacer')];
let sp = 0; WORLD.forEach((w, i) => { if (!w) WORLD[i] = SPACERS[sp++]; });
const sstep = (x) => { x = Math.min(1, Math.max(0, x)); return x * x * (3 - 2 * x); };
let lastCam = NaN;
function layoutWorld() {
  // camera position in screens: each handoff crosses a plain sand page first, then arrives at the next section
  const cam = sstep(Ld) + 2 * (sstep(Ad / 0.45) + sstep(Gd / NOTE_G) + sstep(Bd / 0.4) + sstep(Cd / 0.45) + sstep(Dd / 0.45)) + sstep(Ed / 0.12);
  if (Math.abs(cam - lastCam) < 0.00005) return; lastCam = cam;
  WORLD.forEach((w, i) => {
    const y = i - cam, els = Array.isArray(w) ? w : [w], hide = Math.abs(y) >= 1;
    // % of the layer's own height, not vh: on phones vh ignores the browser's bars, so pages would travel further than they are tall
    const tf = `translate3d(0,${(y * 100).toFixed(3)}%,0)`, vis = hide ? 'hidden' : 'visible';
    els.forEach((el) => { el.style.transform = tf; if (el.style.visibility !== vis) el.style.visibility = vis; });
  });
  shells.setActive(cam > 0.001 && cam < 1.999);                  // the heap/ring canvas only renders while its page is visible
}
parEls.push($('note'), ...WORLD.flat(), $('dh'), $('office'));
