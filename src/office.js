// The "Back to work" screen: an office desk (photo) with a MacBook you click to zoom into. The laptop opens a desktop with three folders
// (My Works, AI Explorations, Resume). Works and AI items open the same case-study popup the sand pages use; Resume shows a small preview.
// Geometry below is in the photo's own 2000x1125 space; the stage keeps that ratio (cover-fit), so hotspots stay glued to the laptop.
import { content as c, board, desk as deskData } from './content.js';
import { mountBoard } from './board.js';
import { createOfficeSound } from './office-audio.js';
import * as beach from './audio.js';

// Two lightings of the SAME desk: the night photo is the day photo relit (see source-art), so every position below is the day photo's,
// in photo space (2000x1125; the stage keeps that ratio): the laptop display outline, its bounding box (the zoom target).
const SCREEN = [[741, 527], [1254, 521], [1267, 858], [733, 858]];
const SCR = { x: 733, y: 521, w: 534, h: 337 };
const ALT = { day: 'An office desk in daylight with a MacBook and a stock ticker overhead', night: 'The same office desk at night, lit by the MacBook screen and the stock ticker overhead' };
const PTS = SCREEN.map((p) => p.join(',')).join(' ');
const LIGHT_KEY = 'office-light', SOUND_KEY = 'office-sound';
const SPEAKER = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9.5h3.6L12 6v12l-4.4-3.5H4z" fill="currentColor"/><path class="w1" d="M15.2 9.2a4 4 0 0 1 0 5.6M17.6 6.8a7.4 7.4 0 0 1 0 10.4" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/><path class="sl" d="M4 4l16 16" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"/></svg>';
const SUN = '<svg viewBox="0 0 20 20" aria-hidden="true"><circle cx="10" cy="10" r="3.6" fill="currentColor"/><path d="M10 2.2v2.2M10 15.6v2.2M2.2 10h2.2M15.6 10h2.2M4.5 4.5l1.6 1.6M13.9 13.9l1.6 1.6M4.5 15.5l1.6-1.6M13.9 6.1l1.6-1.6" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>';
const MOON = '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M15.6 12.4A6.6 6.6 0 0 1 7.6 4.4a6.6 6.6 0 1 0 8 8z" fill="currentColor"/></svg>';
const HUES = { teal: ['#1f8f86', '#62cfc2'], coral: ['#ef6f4d', '#ffab88'], sand: ['#dcb765', '#f6e4b4'], sky: ['#6fb1d8', '#c1e5f7'] };
const LAB_HUES = ['teal', 'coral', 'sand', 'sky'];

function folder(a, b, glyph) {
  const id = 'f' + a.slice(1);
  return `<svg viewBox="0 0 120 100" aria-hidden="true"><defs>
    <linearGradient id="${id}b" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${b}"/><stop offset="1" stop-color="${a}"/></linearGradient>
    <linearGradient id="${id}f" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".55"/><stop offset=".12" stop-color="#fff" stop-opacity=".12"/><stop offset="1" stop-color="#000" stop-opacity=".1"/></linearGradient></defs>
    <ellipse cx="60" cy="92" rx="46" ry="5" fill="#1a0b2e" opacity=".32"/>
    <path d="M10 22a7 7 0 0 1 7-7h26a7 7 0 0 1 5 2l5 5h50a7 7 0 0 1 7 7v54a7 7 0 0 1-7 7H17a7 7 0 0 1-7-7z" fill="${a}"/>
    <path d="M10 33a7 7 0 0 1 7-7h86a7 7 0 0 1 7 7v47a7 7 0 0 1-7 7H17a7 7 0 0 1-7-7z" fill="url(#${id}b)"/>
    <path d="M10 33a7 7 0 0 1 7-7h86a7 7 0 0 1 7 7v47a7 7 0 0 1-7 7H17a7 7 0 0 1-7-7z" fill="url(#${id}f)"/>
    <g transform="translate(60 59)" fill="none" stroke="#fff" stroke-opacity=".92" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round">${glyph}</g></svg>`;
}
const G_WORKS = '<path d="M-13 -9h26v18h-26z"/><path d="M-13 -3h26"/><circle cx="-8" cy="-6" r=".6"/>';
const G_AI = '<path d="M0 -13c1.5 8 4.5 11 12 12.5-7.5 1.5-10.5 4.5-12 12.5-1.5-8-4.5-11-12-12.5 7.5-1.5 10.5-4.5 12-12.5z"/>';
const G_CARE = '<path d="M0 12C-14 3-14 -9-6 -10c4 0 6 2 6 5 0 -3 2 -5 6 -5 8 1 8 13 -6 22z"/>';
const G_CV = '<path d="M-9 -13h13l7 7v19h-20z"/><path d="M4 -13v7h7"/><path d="M-5 1h12M-5 6h8"/>';

// board links -> the case-study popup (index in works / playground items); '#case-next' has no write-up yet
const CASES = { '#case-renewal-check': [0, 'works'], '#case-hireaide': [1, 'works'], '#case-lillia': [2, 'works'], '#case-bumpregain': [3, 'works'], '#case-forgotten-architecture': [4, 'works'], '#case-berlin-club': [0, 'lab'] };

const hot = (cls, extra = '') => `<polygon class="${cls}" points="${PTS}" ${extra}/>`;

export function createOffice({ openCase, onExit }) {
  const root = document.getElementById('office');
  const href = (c.contact.links.find((l) => /r[eé]sum[eé]/i.test(l[0])) || [])[1] || '#';
  root.innerHTML = `
    <div class="of-cam" id="ofCam"><div class="of-stage" id="ofStage">
      <img class="of-img" data-l="day" src="/office-day.webp" alt="${ALT.day}" decoding="async" draggable="false">
      <img class="of-img" data-l="night" src="/office-night.webp" alt="${ALT.night}" decoding="async" draggable="false">
      <div class="of-board" id="ofBoard"></div>
      <button type="button" class="of-mac" id="ofMac" aria-label="Open the MacBook"></button>
      <svg class="of-hot" viewBox="0 0 2000 1125" preserveAspectRatio="none" aria-hidden="true">
        <defs><filter id="ofBlur" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="9"/></filter></defs>
        <g class="of-scr">${hot('of-fill')}${hot('of-glow', 'filter="url(#ofBlur)"')}${hot('of-ring')}</g>
      </svg>
      <span class="of-tag" aria-hidden="true">Open the MacBook</span>
    </div></div>
    <button type="button" class="of-back of-ui" id="ofBack"><span aria-hidden="true">←</span> Back to the beach</button>
    <div class="of-tools of-ui" id="ofTools">
      <button type="button" class="of-back of-allpill" id="ofAll" aria-haspopup="dialog">Stock board <span aria-hidden="true">▸</span></button>
      <button type="button" class="of-snd" id="ofSnd" aria-pressed="true" aria-label="Turn the office sound off" title="Office sound">${SPEAKER}</button>
      <div class="of-seg" role="group" aria-label="Office lighting">
        <button type="button" data-light="day" aria-pressed="false" aria-label="Daylight">${SUN}<span>Day</span></button>
        <button type="button" data-light="night" aria-pressed="true" aria-label="Night">${MOON}<span>Night</span></button>
      </div>
    </div>
    <div class="of-pan of-ui" id="ofPan" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M8 11V6.5a1.5 1.5 0 0 1 3 0V10m0-1.5a1.5 1.5 0 0 1 3 0V11m0-1a1.5 1.5 0 0 1 3 0v4.5c0 3-2 5.5-5 5.5-2.4 0-3.7-1.2-5-3L4.6 14a1.4 1.4 0 0 1 2.2-1.7L8 13.5" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/><path d="M2 5.5 0 7.5l2 2M22 5.5l2 2-2 2" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round" transform="translate(0 -1)"/></svg>Drag to look around</div>
    <div class="os" id="os" inert>
      <div class="os-wall"></div>
      <header class="os-bar">
        <span class="os-l">
          <button type="button" class="os-logo" data-go="desk" aria-label="Back to the desk"><svg viewBox="0 0 20 20" aria-hidden="true"><circle cx="10" cy="8.5" r="4.4" fill="currentColor"/><path d="M2 14.5q2-1.6 4 0t4 0 4 0 4 0" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg></button>
          <b>${c.name}</b><button type="button" data-go="desk">Desk</button><button type="button" data-go="beach">Beach</button>
        </span>
        <span class="os-r"><button type="button" class="os-snd" id="osSnd" aria-pressed="true" aria-label="Turn the office sound off">${SPEAKER}</button><svg viewBox="0 0 20 14" aria-hidden="true"><path d="M2 5.2a11 11 0 0 1 16 0M5 8.4a6.6 6.6 0 0 1 10 0" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/><circle cx="10" cy="11.4" r="1.5" fill="currentColor"/></svg>
          <svg viewBox="0 0 26 14" aria-hidden="true"><rect x="1" y="2" width="21" height="10" rx="3" fill="none" stroke="currentColor" stroke-width="1.4"/><rect x="3" y="4" width="14" height="6" rx="1.6" fill="currentColor"/><path d="M23.6 5.5v3" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>
          <time id="osClock"></time></span>
      </header>
      <main class="os-desk">
        <button type="button" class="os-ic" data-open="works" style="--i:0">${folder('#2d8ef0', '#7fcbff', G_WORKS)}<span class="os-lb">My Works</span></button>
        <button type="button" class="os-ic" data-open="ai" style="--i:1">${folder('#7a5cf0', '#bba4ff', G_AI)}<span class="os-lb">AI Explorations</span></button>
        <button type="button" class="os-ic" data-open="resume" style="--i:2">${folder('#f0a23a', '#ffe08a', G_CV)}<span class="os-lb">Resume</span></button>
        <button type="button" class="os-ic" data-open="care" style="--i:3">${folder('#e0508a', '#ff9fc4', G_CARE)}<span class="os-lb">Things I care about</span></button>
      </main>
      <div class="os-wins" id="osWins"></div>
    </div>`;
  const $ = (id) => document.getElementById(id);
  const cam = $('ofCam');
  const stage = $('ofStage'), os = $('os'), wins = $('osWins'), mac = $('ofMac'), back = $('ofBack');
  let open = false, inOs = false, winKind = '';
  const tools = $('ofTools');

  // ── lighting: day / night (remembered). The night photo sits over the day one and fades in and out; nothing else moves ──
  let light = 'night', amb = null;
  try { const v = localStorage.getItem(LIGHT_KEY); if (v === 'day' || v === 'night') light = v; } catch { /* storage blocked */ }
  function setLight(m, save) {
    if (m !== 'day' && m !== 'night') return; light = m;
    root.dataset.light = m; if (amb) amb.setLight(m);
    tools.querySelectorAll('[data-light]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.light === m)));
    if (save) { try { localStorage.setItem(LIGHT_KEY, m); } catch { /* storage blocked */ } }
  }
  setLight(light, false);

  // ── office ambience (procedural, see office-audio.js): day = a busy floor, night = nearly empty. Off switch in the scene and in the menu bar.
  amb = createOfficeSound();
  let soundOn = true, soundInit = false;
  const syncSnd = () => {
    for (const b of [$('ofSnd'), $('osSnd')]) { b.setAttribute('aria-pressed', String(soundOn)); b.setAttribute('aria-label', soundOn ? 'Turn the office sound off' : 'Turn the office sound on'); b.title = soundOn ? 'Sound on' : 'Sound off'; }
  };
  function setSound(v, save) {
    soundOn = v; syncSnd();
    if (save) { try { localStorage.setItem(SOUND_KEY, v ? 'on' : 'off'); } catch { /* storage blocked */ } }
    if (open) { if (v) amb.start(light); else amb.stop(); }
  }
  $('ofSnd').addEventListener('click', () => setSound(!soundOn, true));
  $('osSnd').addEventListener('click', () => setSound(!soundOn, true));
  tools.querySelector('.of-seg').addEventListener('click', (e) => { const b = e.target.closest('[data-light]'); if (b && b.dataset.light !== light) setLight(b.dataset.light, true); });

  // ── the desktop's clock ──
  const clock = $('osClock');
  const tick = () => { const d = new Date(); clock.textContent = d.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' }) + '  ' + d.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' }); };
  let tickT = 0;

  // ── zoom into the laptop screen / back out ──
  function zoomIn() {
    if (inOs) return; inOs = true; cancelAnimationFrame(glide);
    const vw = innerWidth, vh = innerHeight, W = stage.offsetWidth, H = stage.offsetHeight;
    const k = W / 2000, left = (vw - W) / 2, top = (vh - H) / 2;
    const ox = (SCR.x + SCR.w / 2) * k, oy = (SCR.y + SCR.h / 2) * k;
    const s = Math.max(vw / (SCR.w * k), vh / (SCR.h * k)) * 1.01;
    stage.style.transformOrigin = `${ox}px ${oy}px`;
    stage.style.transform = `translate(${vw / 2 - (left + ox)}px,${vh / 2 - (top + oy)}px) scale(${s})`;
    root.classList.add('mode-os'); os.inert = false; stage.inert = true; back.tabIndex = -1;
  }
  function zoomOut() {
    if (!inOs) return; inOs = false; closeWin();
    resetPan(); stage.style.transform = ''; root.classList.remove('mode-os'); os.inert = true; stage.inert = false; back.tabIndex = 0;
    setTimeout(() => { if (!inOs && open) mac.focus({ preventScroll: true }); }, 1500);
  }
  mac.addEventListener('click', zoomIn);

  // ── panorama: the photo is wider than a phone, so it can be dragged (touch or mouse), with a little momentum. The pan lives in --panx/--pany
  //    (the stage's left/top), apart from the mouse parallax (translate) and the zoom (transform). Items that take keyboard focus are panned into view. ──
  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const pan = $('ofPan');
  let panX = 0, panY = 0, glide = 0, drag = null, suppress = false, hintShown = false, hintT = 0;
  const bounds = () => ({ x: Math.max(0, (stage.offsetWidth * 1.035 - cam.clientWidth) / 2 - 16), y: Math.max(0, (stage.offsetHeight * 1.035 - cam.clientHeight) / 2 - 16) });
  function setPan(x, y) {
    const b = bounds(); panX = Math.max(-b.x, Math.min(b.x, x)); panY = Math.max(-b.y, Math.min(b.y, y));
    stage.style.setProperty('--panx', panX.toFixed(1) + 'px'); stage.style.setProperty('--pany', panY.toFixed(1) + 'px');
    return b;
  }
  function resetPan() { cancelAnimationFrame(glide); panX = panY = 0; stage.style.setProperty('--panx', '0px'); stage.style.setProperty('--pany', '0px'); }
  const hideHint = () => { clearTimeout(hintT); pan.classList.remove('show'); };
  function markPannable() { const b = bounds(); cam.classList.toggle('pannable', b.x > 8 || b.y > 8); return b; }
  function sweep() {                                                   // on arrival the view drifts from one side to the middle, which also shows it can be moved
    const b = markPannable(); if (reduceMotion || b.x < 40) return;
    const from = b.x * 0.62, t0 = performance.now(), dur = 3400; setPan(from, 0);
    const step = (now) => { const u = Math.min(1, (now - t0) / dur), e = 1 - Math.pow(1 - u, 3); setPan(from * (1 - e), 0); if (u < 1) glide = requestAnimationFrame(step); };
    glide = requestAnimationFrame(step);
  }
  function showHint() {
    if (hintShown || !markPannable().x || bounds().x < 40) return; hintShown = true;
    pan.classList.add('show'); hintT = setTimeout(hideHint, 6500);
  }
  cam.addEventListener('pointerdown', (e) => {
    if (inOs || e.button > 0 || !e.isPrimary) return; cancelAnimationFrame(glide);
    drag = { id: e.pointerId, x: e.clientX, y: e.clientY, px: panX, py: panY, moved: false, vx: 0, vy: 0, lx: e.clientX, ly: e.clientY, lt: performance.now() };
  });
  cam.addEventListener('pointermove', (e) => {
    if (!drag || e.pointerId !== drag.id) return;
    const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
    if (!drag.moved) { if (Math.hypot(dx, dy) < 7) return; drag.moved = true; try { cam.setPointerCapture(e.pointerId); } catch { /* not capturable */ } cam.classList.add('drag'); hideHint(); hintShown = true; }
    const now = performance.now(), dt = Math.max(1, now - drag.lt);
    drag.vx = 0.8 * drag.vx + 0.2 * ((e.clientX - drag.lx) / dt * 16); drag.vy = 0.8 * drag.vy + 0.2 * ((e.clientY - drag.ly) / dt * 16);
    drag.lx = e.clientX; drag.ly = e.clientY; drag.lt = now;
    setPan(drag.px + dx, drag.py + dy);
  });
  const endDrag = (e) => {
    if (!drag || e.pointerId !== drag.id) return; const d = drag; drag = null; cam.classList.remove('drag');
    if (!d.moved) return;
    suppress = true; setTimeout(() => { suppress = false; }, 80);        // a drag that ends on the laptop or a link is not a click
    if (performance.now() - d.lt > 90 || reduceMotion) return;
    let vx = Math.max(-34, Math.min(34, d.vx)), vy = Math.max(-34, Math.min(34, d.vy));
    const coast = () => { vx *= 0.91; vy *= 0.91; setPan(panX + vx, panY + vy); if (Math.hypot(vx, vy) > 0.25) glide = requestAnimationFrame(coast); };
    glide = requestAnimationFrame(coast);
  };
  cam.addEventListener('pointerup', endDrag); cam.addEventListener('pointercancel', endDrag);
  cam.addEventListener('click', (e) => { if (suppress) { e.stopPropagation(); e.preventDefault(); } }, true);
  cam.addEventListener('focusin', (e) => {                               // keyboard: bring the focused item into view
    if (inOs || drag) return; const r = e.target.getBoundingClientRect(), m = 14;
    let dx = 0, dy = 0;                                                  // only items that fit on screen are moved (the laptop's click area is wider than a phone)
    if (r.width < cam.clientWidth - 2 * m) { if (r.left < m) dx = m - r.left; else if (r.right > cam.clientWidth - m) dx = cam.clientWidth - m - r.right; }
    if (r.height < cam.clientHeight - 2 * m) { if (r.top < m) dy = m - r.top; else if (r.bottom > cam.clientHeight - m) dy = cam.clientHeight - m - r.bottom; }
    if (dx || dy) setPan(panX + dx, panY + dy);
  });
  addEventListener('keydown', (e) => {
    if (!open || inOs || full || document.body.classList.contains('cs-on') || !/^Arrow(Left|Right|Up|Down)$/.test(e.key) || e.target.closest?.('input,textarea')) return;
    const k = 90; setPan(panX + (e.key === 'ArrowLeft' ? k : e.key === 'ArrowRight' ? -k : 0), panY + (e.key === 'ArrowUp' ? k : e.key === 'ArrowDown' ? -k : 0));
  });
  addEventListener('resize', () => { if (open) { markPannable(); setPan(panX, panY); } });

  // ── the hanging stock board: a compact live board sits on the photo's ticker; "All data" opens the full one ──
  const hang = mountBoard($('ofBoard'), board, { compact: true, manual: true });
  let full = null, fullApi = null, fullFrom = null;
  const onBoardOpen = (e) => { const a = e.target.closest('a'), hit = CASES[e.detail.href]; if (hit) openCase(hit[0], a, hit[1]); };
  function openFull(from) {
    if (full) return; fullFrom = from;
    full = document.createElement('div'); full.className = 'of-full'; full.setAttribute('role', 'dialog'); full.setAttribute('aria-modal', 'true'); full.setAttribute('aria-label', board.title);
    full.innerHTML = '<button type="button" class="of-fclose">Close <span aria-hidden="true">✕</span></button><div class="of-fbox"></div>';
    root.appendChild(full); cam.inert = true; back.inert = true; tools.inert = true;
    fullApi = mountBoard(full.querySelector('.of-fbox'), board);
    full.addEventListener('board:open', onBoardOpen);
    full.addEventListener('click', (e) => { if (e.target === full || e.target.closest('.of-fclose')) closeFull(); });
    full.addEventListener('keydown', (e) => {                              // keep Tab inside the popout
      if (e.key !== 'Tab') return;
      const f = [...full.querySelectorAll('a[href],button')].filter((n) => !n.closest('[inert]') && n.offsetParent !== null); if (!f.length) return;
      const first = f[0], last = f[f.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); } else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    });
    requestAnimationFrame(() => full?.classList.add('in'));
    full.querySelector('.of-fclose').focus({ preventScroll: true });
  }
  function closeFull() {
    if (!full) return; const f = full; full = null; fullApi?.destroy(); fullApi = null;
    cam.inert = false; back.inert = false; tools.inert = false; f.classList.remove('in'); setTimeout(() => f.remove(), 260);
    fullFrom?.focus?.({ preventScroll: true });
  }
  $('ofBoard').addEventListener('board:open', onBoardOpen);
  $('ofAll').addEventListener('click', (e) => openFull(e.currentTarget));
  $('ofBoard').addEventListener('board:expand', (e) => openFull(e.target.closest('button') || e.target));

  // ── folder windows ──
  function tiles(items, kind, hueOf) {
    return `<div class="w-tiles">${items.map((it, i) => { const h = HUES[hueOf(it, i)]; return `<button type="button" class="w-tile" data-case="${i}" data-kind="${kind}">
      <span class="w-cover" style="--a:${h[0]};--b:${h[1]}"><em>${it.n || String(i + 1).padStart(2, '0')}</em><i>${it.tag}</i></span><b>${it.title}</b></button>`; }).join('')}</div>`;
  }
  function body(kind) {
    if (kind === 'works') return { title: 'My Works', sub: '5 case studies', html: tiles(c.works.items.slice(0, 5), 'works', (it, i) => it.hue || LAB_HUES[i % 4]) };
    if (kind === 'ai') return { title: 'AI Explorations', sub: `${c.playground.items.length} experiments`, html: tiles(c.playground.items, 'lab', (it, i) => LAB_HUES[(i + 1) % 4]) };
    if (kind === 'care') {
      const li = (a) => a.map((t) => `<li>${t}</li>`).join(''), d = deskData, ph = d.philosophy;
      return { title: 'Things I care about', sub: '4 notes', html: `<div class="w-care">
        <section class="cr-card"><h4>${ph.design.title}</h4><ul>${li(ph.design.lines)}</ul></section>
        <section class="cr-card"><h4>${ph.life.title}</h4><ul>${li(ph.life.lines)}</ul></section>
        <section class="cr-card"><h4>${d.wishlist.title}</h4><ul>${li(d.wishlist.items)}</ul></section>
        <section class="cr-card"><h4>${c.wanted.label}</h4><ul>${li(c.wanted.yes)}</ul><p>${c.wanted.note}</p></section></div>` };
    }
    const pdf = href && href !== '#';
    return { title: 'Resume', sub: '1 document', html: `<div class="w-resume">
      <div class="rs-paper" aria-hidden="true"><h5>${c.name}</h5><p>${c.role}</p><u></u><i style="--w:92%"></i><i style="--w:78%"></i><i style="--w:86%"></i><u></u><i style="--w:70%"></i><i style="--w:88%"></i><i style="--w:60%"></i><u></u><i style="--w:84%"></i><i style="--w:72%"></i></div>
      <div class="rs-meta"><h3>${c.name} · ${c.role}</h3><p>[swap] Experience, education, skills and tools on a single page.</p>
        ${pdf ? `<a class="rs-btn" href="${href}" target="_blank" rel="noopener">Open résumé (PDF)</a>` : `<span class="rs-btn off" title="Add the PDF link to content.js (contact.links)">Résumé PDF · coming soon</span>`}</div></div>` };
  }
  function openWin(kind) {
    if (winKind === kind) return;
    wins.innerHTML = ''; winKind = kind;
    const b = body(kind), w = document.createElement('section');
    w.className = 'os-win'; w.setAttribute('role', 'dialog'); w.setAttribute('aria-label', b.title);
    w.innerHTML = `<div class="w-bar"><span class="w-dots"><button type="button" class="w-x" data-close aria-label="Close ${b.title}"><svg viewBox="0 0 10 10" aria-hidden="true"><path d="M2.6 2.6l4.8 4.8M7.4 2.6L2.6 7.4" stroke="currentColor" stroke-width="1.3" stroke-linecap="round"/></svg></button><i></i><i></i></span><span class="w-ttl">${b.title}</span><span class="w-sub">${b.sub}</span></div><div class="w-pane">${b.html}</div>`;
    wins.appendChild(w);
    os.querySelectorAll('.os-ic').forEach((n) => n.classList.toggle('sel', n.dataset.open === kind));
    requestAnimationFrame(() => w.classList.add('in'));
    w.querySelector('.w-tile,.rs-btn:not(.off)')?.focus({ preventScroll: true });
    const bar = w.querySelector('.w-bar');                                 // drag it by the title bar
    bar.addEventListener('pointerdown', (e) => {
      if (e.target.closest('button')) return;
      const r = w.getBoundingClientRect(), dx = e.clientX - r.left, dy = e.clientY - r.top;
      w.style.transform = 'none'; w.style.left = r.left + 'px'; w.style.top = r.top + 'px';
      bar.setPointerCapture(e.pointerId); bar.classList.add('drag');
      const mv = (ev) => { w.style.left = Math.min(innerWidth - 80, Math.max(-r.width + 80, ev.clientX - dx)) + 'px'; w.style.top = Math.min(innerHeight - 40, Math.max(34, ev.clientY - dy)) + 'px'; };
      const up = () => { bar.classList.remove('drag'); bar.removeEventListener('pointermove', mv); bar.removeEventListener('pointerup', up); };
      bar.addEventListener('pointermove', mv); bar.addEventListener('pointerup', up);
    });
  }
  function closeWin() {
    if (!winKind) return; const k = winKind; winKind = '';
    const w = wins.firstElementChild; if (w) { w.classList.remove('in'); w.classList.add('out'); setTimeout(() => w.remove(), 220); }
    os.querySelectorAll('.os-ic').forEach((n) => n.classList.remove('sel'));
    os.querySelector(`.os-ic[data-open="${k}"]`)?.focus({ preventScroll: true });
  }

  os.addEventListener('click', (e) => {
    const ic = e.target.closest('[data-open]'); if (ic) { openWin(ic.dataset.open); return; }
    if (e.target.closest('[data-close]')) { closeWin(); return; }
    const t = e.target.closest('[data-case]'); if (t) { openCase(+t.dataset.case, t, t.dataset.kind); return; }
    const g = e.target.closest('[data-go]'); if (g) { g.dataset.go === 'beach' ? onExit() : zoomOut(); return; }
    if (!e.target.closest('.os-win')) { os.querySelectorAll('.os-ic').forEach((n) => n.classList.remove('sel')); if (winKind && e.target.closest('.os-desk,.os-wall')) closeWin(); }
  });
  back.addEventListener('click', () => onExit());
  addEventListener('keydown', (e) => {
    if (!open || e.key !== 'Escape' || document.body.classList.contains('cs-on')) return;
    if (full) { closeFull(); return; }
    if (winKind) closeWin(); else if (inOs) zoomOut();
  });

  return {
    isOpen: () => open,
    show() {
      if (open) return; open = true; tick(); tickT = setInterval(tick, 20000);
      root.classList.add('on'); document.body.classList.add('office-on'); sweep(); setTimeout(() => { if (open && !inOs) showHint(); }, 4200);
      if (!soundInit) {                                                    // first visit: follow the visitor's sound choice (muted on the intro = start silent), else their saved preference
        soundInit = true; let saved = null; try { saved = localStorage.getItem(SOUND_KEY); } catch { /* storage blocked */ }
        soundOn = beach.isOn() && saved !== 'off'; syncSnd();
      }
      beach.duck(true); if (soundOn) amb.start(light);                    // the sea steps aside; the office room tone fades in under the clouds
      setTimeout(() => { if (open) hang.start(); }, 2300);                  // once the clouds have cleared, the board powers on
    },
    hide() {
      if (!open) return; open = false; cancelAnimationFrame(glide); hideHint(); clearInterval(tickT); hang.stop(); closeFull(); amb.stop(); beach.duck(false);
      root.classList.remove('on'); document.body.classList.remove('office-on');
      setTimeout(() => { if (!open) { inOs = false; closeWin(); stage.style.transform = ''; root.classList.remove('mode-os'); os.inert = true; stage.inert = false; back.tabIndex = 0; } }, 1000);
    },
  };
}
