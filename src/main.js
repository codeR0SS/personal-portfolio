import './style.css';
import { createScene } from './scene.js';
import { render, renderNote, renderPostcard, renderCases, fillCase, updateClock } from './ui.js';
import * as audio from './audio.js';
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
let At = 0, Ad = 0, Bt = 0, Bd = 0, Ct = 0, Cd = 0, Dt = 0, Dd = 0, contact = null, ai = null, desk = null, remind = null; // stage progress: AI newspaper (A) and desk (B) // AI-section scroll progress (target / smoothed)
const mouse = { x: 0, y: 0 };
window.addEventListener('pointermove', (e) => { mouse.x = (e.clientX / innerWidth) * 2 - 1; mouse.y = (e.clientY / innerHeight) * 2 - 1; });

let cur = 0, intro = 0, entered = false, last = performance.now(), t0 = last;
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  const max = Math.max(1, document.documentElement.scrollHeight - innerHeight);
  const target = Math.min(1, Math.max(0, scrollY / max));
  cur += (target - cur) * (reduce ? 1 : Math.min(1, dt * 3.2));
  if (entered && intro < 1) intro = Math.min(1, intro + dt * 0.45);
  world.update(cur, (now - t0) / 1000, dt, mouse, entered ? 1 - Math.pow(1 - intro, 3) : 0);
  updateClock(cur);
  Ad += (At - Ad) * Math.min(1, dt * 4.5); Bd += (Bt - Bd) * Math.min(1, dt * 4.5); ai?.update(Ad, Bd); Cd += (Ct - Cd) * Math.min(1, dt * 4.5); desk?.update(Bd, Cd); Dd += (Dt - Dd) * Math.min(1, dt * 4.5); remind?.update(Cd, Dd); contact?.update(Dd); layoutWorld();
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
function check() { if (isDone()) { $('enter').disabled = false; $('enter').classList.add('ready'); } }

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

// The note is a toggle: scrolling down dismisses it, and scrolling back up at the very top brings it back.
const noteEl = $('note'), B = document.body;
let noteTimer = 0, peelTimer = 0;
const DOWN_KEYS = [' ', 'ArrowDown', 'PageDown', 'End', 'Enter'], UP_KEYS = ['ArrowUp', 'PageUp', 'Home'];
let touchY = 0;
const wantsDown = (e) => e.type === 'wheel' ? e.deltaY > 0 : e.type === 'touchmove' ? e.touches[0].clientY < touchY - 6 : DOWN_KEYS.includes(e.key);
const wantsUp = (e) => e.type === 'wheel' ? e.deltaY < 0 : e.type === 'touchmove' ? e.touches[0].clientY > touchY + 6 : UP_KEYS.includes(e.key);
const EV = ['wheel', 'touchstart', 'touchmove', 'keydown'];
const onTouchStart = (e) => { touchY = e.touches[0].clientY; };

function showNote(back = false) {
  if (noteShown && !back) return; noteShown = true;
  clearTimeout(noteTimer);
  B.classList.remove('note-out'); void noteEl.offsetWidth; B.classList.add('note-on'); B.classList.toggle('note-back', back);
  peel.set(1); clearTimeout(peelTimer);
  peelTimer = setTimeout(() => peel.animate(1, 0, reduce ? 0 : 1800), reduce ? 0 : back ? 300 : 1100); // lay the page down
  if (back) B.classList.add('locked');
  const onDown = (e) => {
    if (e.type === 'touchstart') return onTouchStart(e);
    if (wantsDown(e)) dismissNote();
  };
  const off = () => { EV.forEach((t) => removeEventListener(t, onDown)); noteEl.removeEventListener('click', dismissNote); };
  dismissNote = () => {
    off(); noteEl.style.pointerEvents = 'none'; clearTimeout(peelTimer); peel.animate(peel.value(), 1, reduce ? 0 : 1500); // peel the page away
    B.classList.replace('note-on', 'note-out'); B.classList.add('sand-on'); shells.show(); // land on the sand page; scrolling stays locked (hero comes later via reveal())
    noteTimer = setTimeout(armReopen, 1800);
  };
  noteTimer = setTimeout(() => {
    EV.forEach((t) => addEventListener(t, onDown, { passive: true }));
    noteEl.style.pointerEvents = 'auto'; noteEl.addEventListener('click', dismissNote);
  }, reduce ? 300 : back ? 1900 : 3900); // ignore input while the note is still arriving
}
let dismissNote = () => {};

// Sand page: scrolling scrubs a 0..1 "spread" value (heap → ring, postcard revealed). Scrolling up at 0 reopens the note.
const clamp01 = (x) => Math.min(1, Math.max(0, x)), easeOut = (x) => 1 - Math.pow(1 - x, 3);
let lastP = -1; const pcEls = [...document.querySelectorAll('#postcard [data-a]')];
function sandUI(P) {
  if (Math.abs(P - lastP) < 0.0005) return; lastP = P;
  $('postcard').classList.toggle('live', P > 0.9 && At < 0.02);
  pcEls.forEach((el) => el.style.setProperty('--t', easeOut(clamp01((P - +el.dataset.a) / 0.4)).toFixed(4)));
}
function armReopen() {
  const onUp = (e) => {
    if (e.type === 'touchstart') return onTouchStart(e);
    if (B.classList.contains('cs-on') || remind?.busy()) return;
    if (Dt > 0.001 || Ct > 0.001 || Bt > 0.001 || At > 0.001 || shells.target() > 0.001 || shells.atZeroFor() < 450 || !wantsUp(e)) return; // only a deliberate pull once fully gathered
    off(); showNote(true);
  };
  const onScrub = (e) => {
    if (B.classList.contains('cs-on') || remind?.busy()) return;
    let d = 0;
    if (e.type === 'wheel') d = e.deltaY / 1500;
    else if (e.type === 'touchmove') { d = (touchY - e.touches[0].clientY) / 700; touchY = e.touches[0].clientY; }
    else if (e.type === 'keydown') {
      if (e.key === 'Home' || e.key === 'End') d = e.key === 'End' ? 1 : -1;
      d = DOWN_KEYS.includes(e.key) ? 0.2 : UP_KEYS.includes(e.key) ? -0.2 : 0;
    }
    if (!d) return;
    if (e.type === 'keydown' && e.key === 'End') { shells.setTarget(1); At = 1; Bt = 1; Ct = 1; Dt = 1; return; }
    if (e.type === 'keydown' && e.key === 'Home') { Dt = 0; Ct = 0; Bt = 0; At = 0; shells.setTarget(0); return; }
    const k = (v) => Math.min(1, Math.max(0, v));
    if (Ct >= 0.999 && (d > 0 || Dt > 0.001)) Dt = k(Dt + d * 0.9);                       // contact booklet
    else if (Bt >= 0.999 && (d > 0 || Ct > 0.001)) Ct = k(Ct + d * 0.9);                       // the buried reminder
    else if (At >= 0.999 && (d > 0 || Bt > 0.001)) Bt = k(Bt + d * 0.9);                       // desk with the paper artifacts
    else if (shells.target() >= 0.999 && (d > 0 || At > 0.001)) At = k(At + d * 0.9);     // AI newspaper
    else shells.setTarget(shells.target() + d);
  };
  const off = () => EV.forEach((t) => { removeEventListener(t, onUp); removeEventListener(t, onScrub); });
  EV.forEach((t) => addEventListener(t, onUp, { passive: true }));   // registered first, so it sees the value from before this gesture
  EV.forEach((t) => addEventListener(t, onScrub, { passive: true }));
}
function enter() {
  if (leaving || entered) return; leaving = true;
  audio.toggle(true);
  if (reduce || tv.error || tv.readyState < 2) return showNote();
  $('intro').classList.add('go');
  tv.play().catch(() => showNote());
  tv.addEventListener('timeupdate', () => { if (tv.duration && tv.duration - tv.currentTime <= 3) showNote(); });
  tv.addEventListener("ended", () => showNote());
  tv.addEventListener("error", () => showNote());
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
  const cam = 2 * (sstep(Ad / 0.45) + sstep(Bd / 0.4) + sstep(Cd / 0.45) + sstep(Dd / 0.45));
  WORLD.forEach((w, i) => {
    const y = i - cam, els = Array.isArray(w) ? w : [w];
    els.forEach((el) => { el.style.transform = `translate3d(0,${(y * 100).toFixed(3)}vh,0)`; el.style.visibility = Math.abs(y) >= 1 ? 'hidden' : 'visible'; });
  });
}
