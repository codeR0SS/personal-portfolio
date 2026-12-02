import './still.css';

// The still screen shown before the intro video: the video's first frame, framed like a print, with the name, role and a
// photo-metadata style bio. Pressing the red button (or the photo) opens the print out to fill the screen and starts the video
// underneath; once the video's first frame is on screen the print fades away, so the hand-off is seamless.
//
//   mountStill(containerEl, data, onDone, { video })
//   - containerEl: an empty element that sits above the video and below the entry buttons
//   - data: `stillScreen` from content.js (every word on this screen comes from there)
//   - onDone(reason): called once, when the video ends ('ended'), the visitor skips ('skip') or continues past a failed
//     video ('continue'). The caller then shows the entry buttons at full emphasis.
//   - video: the <video> to play (optional; one is created inside the container if missing)
// Returns { finish(), skip() }. The container also fires a 'still:sound' event ({ detail: { on } }) when the video's own sound
// starts or stops, so the page can lower its ambient audio.

const esc = (t) => String(t ?? '').replace(/[&<>"]/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]));

export function mountStill(containerEl, data, onDone = () => {}, opts = {}) {
  const ui = data.ui || {}, [pw, ph] = data.posterSize || [1280, 720];
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const root = document.createElement('section');
  root.className = 'st';
  root.setAttribute('aria-label', `${data.name}, ${data.role}`);
  root.innerHTML = `
    <div class="st-bg" aria-hidden="true"></div>
    <div class="st-photo">
      <picture>${data.posterWebp ? `<source type="image/webp" srcset="${esc(data.posterWebp)}">` : ''}<img src="${esc(data.poster)}" width="${pw}" height="${ph}" alt="${esc(data.posterAlt)}" decoding="async" fetchpriority="high"></picture>
    </div>
    <div class="st-ui">
      <div class="st-grid">
        <figure class="st-fig">
          <div class="st-frame"><div class="st-hole" aria-hidden="true"></div></div>
          <div class="st-under">
            <figcaption class="st-cap">${esc(data.caption)}</figcaption>
            <div class="st-press">
              <button class="st-btn" type="button" aria-label="${esc(ui.playAria)}"><i aria-hidden="true"></i></button>
              <span class="st-plabel" aria-hidden="true">${esc(ui.play)}</span>
            </div>
          </div>
        </figure>
        <div class="st-text">
          <h1 class="st-name">${esc(data.name)}</h1>
          <p class="st-role">${esc(data.role)}</p>
          <p class="st-line">${esc(data.line)}</p>
          <dl class="st-meta">${(data.meta || []).slice(0, 5).map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>
        </div>
      </div>
    </div>
    <div class="st-bar">
      <button class="st-snd" type="button" aria-pressed="false"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9.5h3.6L12 6v12l-4.4-3.5H4z" fill="currentColor"/><path class="w" d="M15.2 9.2a4 4 0 0 1 0 5.6M17.6 6.8a7.4 7.4 0 0 1 0 10.4" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/><path class="x" d="M15.5 9.5l5 5m0-5l-5 5" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/></svg><span>${esc(ui.soundOff)}</span></button>
      <button class="st-skip" type="button">${esc(ui.skip)}</button>
    </div>
    <div class="st-fail" hidden><p>${esc(ui.failed)}</p><button class="st-cont" type="button">${esc(ui.cont)}</button></div>`;
  containerEl.appendChild(root);

  let video = opts.video;
  if (!video) { video = document.createElement('video'); video.playsInline = true; video.muted = true; video.className = 'st-video'; containerEl.prepend(video); }
  video.muted = true;                                              // muted by default; the toggle turns the clip's own sound on

  const $ = (s) => root.querySelector(s);
  const photo = $('.st-photo'), hole = $('.st-hole'), btn = $('.st-btn'), skipBtn = $('.st-skip'), snd = $('.st-snd'), fail = $('.st-fail');
  let state = 'still', done = false, soundOn = false, framed = false, expanded = false, failT = 0, emitted = false;

  // ---- the print: a copy of the poster laid out exactly as the full-screen video will be (object-fit: cover, so it may run
  // past the screen edges), then scaled down and clipped to the frame's window. Opening it out is a transform + clip-path
  // animation that ends on the video's own framing; the frame itself can show the whole picture, even on a tall phone. ----
  function geom() {
    const W = containerEl.clientWidth || innerWidth, H = containerEl.clientHeight || innerHeight;
    const k = Math.max(W / pw, H / ph), cW = pw * k, cH = ph * k, ox = (W - cW) / 2, oy = (H - cH) / 2;
    photo.style.left = ox.toFixed(2) + 'px'; photo.style.top = oy.toFixed(2) + 'px'; photo.style.width = cW.toFixed(2) + 'px'; photo.style.height = cH.toFixed(2) + 'px';
    return { W, H, cW, cH, ox, oy };
  }
  const px = (v) => Math.max(0, v).toFixed(2) + 'px';
  const fullClip = (g) => `inset(${px(-g.oy)} ${px(g.cW + g.ox - g.W)} ${px(g.cH + g.oy - g.H)} ${px(-g.ox)})`;   // just the screen
  function place() {
    const g = geom();
    if (state !== 'still') { photo.style.transform = 'none'; photo.style.clipPath = fullClip(g); return; }
    const f = hole.getBoundingClientRect(), c = containerEl.getBoundingClientRect();
    if (!f.width || !f.height) return;
    const x = f.left - c.left - g.ox, y = f.top - c.top - g.oy;                  // the window, in the copy's own coordinates
    const s = Math.max(f.width / g.cW, f.height / g.cH);
    const tx = x + f.width / 2 - (s * g.cW) / 2, ty = y + f.height / 2 - (s * g.cH) / 2;
    const L = (x - tx) / s, T = (y - ty) / s, R = g.cW - (x + f.width - tx) / s, B = g.cH - (y + f.height - ty) / s;
    photo.style.transform = `translate(${tx.toFixed(2)}px,${ty.toFixed(2)}px) scale(${s.toFixed(5)})`;
    photo.style.clipPath = `inset(${px(T)} ${px(R)} ${px(B)} ${px(L)})`;
  }
  place();
  const ro = 'ResizeObserver' in window ? new ResizeObserver(place) : null; ro?.observe($('.st-grid'));
  addEventListener('resize', place); $('.st-ui').addEventListener('scroll', place, { passive: true });
  document.fonts?.ready.then(place);

  // ---- load the video without delaying the first paint: metadata once the screen is up, the rest when the browser is idle ----
  requestAnimationFrame(() => requestAnimationFrame(() => {
    if (!video.getAttribute('src') && !video.currentSrc) { video.preload = 'metadata'; video.src = data.video; }
    const upgrade = () => { if (video.preload !== 'auto') video.preload = 'auto'; };
    if ('requestIdleCallback' in window) requestIdleCallback(upgrade, { timeout: 2500 }); else setTimeout(upgrade, 1200);
  }));

  const emit = (on) => { if (on === emitted) return; emitted = on; containerEl.dispatchEvent(new CustomEvent('still:sound', { detail: { on } })); };
  const syncSound = () => emit(soundOn && !video.paused && !video.ended && !done);
  function setSound(on) {
    soundOn = on; video.muted = !on;
    snd.setAttribute('aria-pressed', String(on)); snd.querySelector('span').textContent = on ? ui.soundOn : ui.soundOff;
    syncSound();
  }
  snd.addEventListener('click', () => setSound(!soundOn));
  ['play', 'playing', 'pause', 'ended'].forEach((t) => video.addEventListener(t, syncSound));

  // ---- the hand-off: keep the print until the video's first frame is on screen, then cross-fade ----
  function handoff() { if (framed && expanded && state === 'video') root.classList.add('handoff'); }
  function firstFrame() {
    framed = true; clearTimeout(failT);
    if (state === 'failed') { state = 'video'; root.classList.remove('failed'); fail.hidden = true; }   // it came through after all
    handoff();
  }
  function watchFrame() {
    if ('requestVideoFrameCallback' in video) video.requestVideoFrameCallback(() => firstFrame());
    else video.addEventListener('playing', () => requestAnimationFrame(firstFrame), { once: true });
  }

  function expand(onEnd) {
    root.classList.add('playing'); root.classList.toggle('instant', reduce.matches);
    photo.style.transform = 'none'; photo.style.clipPath = fullClip(geom());
    const end = () => { expanded = true; onEnd?.(); handoff(); };
    if (reduce.matches) end(); else setTimeout(end, 820);
  }
  function showFail() {
    if (done || state === 'ended') return;
    state = 'failed'; root.classList.add('failed'); fail.hidden = false;
    $('.st-cont').focus({ preventScroll: true });
  }

  function press() {
    if (state !== 'still') return;
    state = 'video';
    if (!video.getAttribute('src') && !video.currentSrc) video.src = data.video;
    video.preload = 'auto'; video.muted = !soundOn;
    // play() inside the click unlocks playback (and sound, if the visitor turned it on). While the print opens out the clip is
    // held on its first frame, the frame the print shows, and it rolls from there once the print fills the screen.
    let held = false;
    const p = video.play();
    if (root.contains(document.activeElement)) skipBtn.focus({ preventScroll: true });   // the button is going away: keep keyboard focus on screen
    if (reduce.matches) watchFrame();
    else if (p && p.then) p.then(() => { if (!expanded && state === 'video') { held = true; video.pause(); try { video.currentTime = 0; } catch { /* not seekable */ } } }, () => {});
    expand(() => {
      if (reduce.matches || state !== 'video') return;
      watchFrame();
      if (held) video.play().catch(() => showFail());
    });
    if (p && p.catch) p.catch(() => showFail());
    if (video.error) showFail();
    failT = setTimeout(() => { if (!framed) showFail(); }, 12000);  // nothing after 12 s: offer a way on
  }
  btn.addEventListener('click', press);
  hole.addEventListener('click', press);
  video.addEventListener('error', () => { if (state === 'video') showFail(); });

  function complete(reason) {
    if (done) return; done = true; state = 'ended'; clearTimeout(failT);
    root.classList.add('ended'); removeEventListener('keydown', onKey); syncSound();
    const a = document.activeElement, focusWasHere = root.contains(a) && a.matches(':focus-visible');   // a keyboard user was on these controls
    onDone(reason, { focusWasHere });
  }
  video.addEventListener('ended', () => { if (state === 'video') complete('ended'); });

  // Skip: jump straight to the end of the clip and keep its last frame as the background.
  function skip() {
    if (done) return;
    if (state === 'failed') return complete('continue');
    const wasStill = state === 'still';
    state = 'video';
    if (wasStill) { root.classList.add('instant'); expand(); }
    if (!video.getAttribute('src') && !video.currentSrc) { video.preload = 'auto'; video.src = data.video; }
    const toEnd = () => {
      try { video.pause(); if (isFinite(video.duration)) video.currentTime = Math.max(0, video.duration - 0.05); } catch { /* not seekable yet */ }
    };
    video.addEventListener('seeked', () => requestAnimationFrame(() => { framed = true; expanded = true; root.classList.add('handoff'); }), { once: true });
    if (video.readyState >= 1) toEnd(); else video.addEventListener('loadedmetadata', toEnd, { once: true });
    state = 'skipping';
    complete('skip');
  }
  skipBtn.addEventListener('click', skip);
  $('.st-cont').addEventListener('click', () => { fail.hidden = true; complete('continue'); });
  function onKey(e) { if (e.key === 'Escape' && !done) { e.preventDefault(); skip(); } }
  addEventListener('keydown', onKey);

  return {
    skip,
    // The visitor has moved on (entered the beach / went back to work): silence the clip and retire the controls.
    finish() { if (!done) complete('skip'); setSound(false); root.classList.add('ended'); },
  };
}
