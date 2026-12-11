import * as THREE from 'three';
import './pingpong.css';
import { defaults } from './config.js';
import * as P from './physics.js';
import { buildScene, makePaddle, drawBoard } from './scene.js';
import { createAudio } from './audio.js';

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const other = (s) => (s === 'player' ? 'ai' : 'player');
const gauss = () => {
  let u = 0;
  let v = 0;
  while (!u) u = Math.random();
  while (!v) v = Math.random();
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
};
const fmtTime = (s) => {
  const t = Math.max(0, Math.ceil(s));
  return `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`;
};
const esc = (s) => String(s).replace(/[&<>"]/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[ch]);

function storage(key) {
  return {
    get() { try { return JSON.parse(localStorage.getItem(key)) || {}; } catch { return {}; } },
    set(v) { try { localStorage.setItem(key, JSON.stringify(v)); } catch { /* storage blocked */ } },
  };
}

function template(cfg) {
  const c = cfg.copy;
  return `
  <canvas class="pp-canvas" role="img" aria-label="${esc(c.canvasLabel)}"></canvas>
  <div class="pp-hud" hidden>
    <div class="pp-left">
      <div class="pp-chip" aria-hidden="true">
        <span class="pp-you">${esc(c.you)}</span><b class="pp-you" data-you>0</b>
        <span>:</span>
        <b class="pp-them" data-ai>0</b><span class="pp-them">${esc(c.opponent)}</span>
      </div>
      <div class="pp-chip pp-meta" aria-hidden="true"><span data-time>${fmtTime(cfg.durationSec)}</span><span class="pp-dot">·</span><span data-rally>Rally 0</span></div>
    </div>
    <div class="pp-btns">
      <button class="pp-btn" type="button" data-sound aria-pressed="false" aria-label="Sound">&#9834; <span class="pp-btn-text" data-sound-text>Sound off</span></button>
      <button class="pp-btn" type="button" data-pause aria-label="Pause">II</button>
      <button class="pp-btn" type="button" data-quit aria-label="${esc(c.quit)}">&#10005;</button>
    </div>
  </div>
  <div class="pp-zoom" hidden>
    <button class="pp-btn" type="button" data-zoom-in aria-label="Zoom in">+</button>
    <button class="pp-btn" type="button" data-zoom-out aria-label="Zoom out">&minus;</button>
  </div>
  <div class="pp-toast" aria-hidden="true"></div>
  <p class="pp-sr" aria-live="polite" data-live></p>

  <div class="pp-overlay" data-screen="start">
    <div class="pp-card" role="dialog" aria-modal="false" aria-labelledby="pp-title">
      <p class="pp-kicker">${esc(c.kicker)}</p>
      <h2 id="pp-title">${esc(c.title)}</h2>
      <p>${esc(c.intro)}</p>
      <p class="pp-small">${esc(c.keys)}</p>
      <label class="pp-check"><input type="checkbox" data-slow /> ${esc(c.slow)}</label>
      <div class="pp-bests" data-bests></div>
      <div class="pp-row">
        <button class="pp-primary" type="button" data-play>${esc(c.play)}</button>
        <button class="pp-secondary" type="button" data-skip>${esc(c.skip)}</button>
      </div>
    </div>
  </div>

  <div class="pp-overlay" data-screen="pause" hidden>
    <div class="pp-card" role="dialog" aria-labelledby="pp-paused">
      <h2 id="pp-paused">${esc(c.pausedTitle)}</h2>
      <div class="pp-row">
        <button class="pp-primary" type="button" data-resume>${esc(c.resume)}</button>
        <button class="pp-secondary" type="button" data-quit2>${esc(c.quit)}</button>
      </div>
    </div>
  </div>

  <div class="pp-overlay" data-screen="end" hidden>
    <div class="pp-card" role="dialog" aria-labelledby="pp-end">
      <p class="pp-kicker">Time's up</p>
      <h2 id="pp-end" data-end-title></h2>
      <p class="pp-result" data-end-score></p>
      <p data-end-rally></p>
      <div class="pp-bests" data-end-bests></div>
      <div class="pp-row">
        <button class="pp-primary" type="button" data-again>${esc(c.again)}</button>
        <button class="pp-secondary" type="button" data-back>${esc(c.back)}</button>
      </div>
    </div>
  </div>`;
}

/**
 * Mount the game into `container` (give it a size, e.g. height: 100vh).
 * Returns { destroy, pause }.
 */
export function mountPingPong(container, options = {}) {
  const cfg = { ...defaults, ...options, copy: { ...defaults.copy, ...(options.copy || {}) } };
  const c = cfg.copy;
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const coarse = window.matchMedia('(pointer: coarse)').matches;
  const best = storage(cfg.storageKey);

  container.classList.add('pp-root');
  container.innerHTML = template(cfg);
  const $ = (s) => container.querySelector(s);
  const canvas = $('.pp-canvas');
  const hud = $('.pp-hud');
  const toastEl = $('.pp-toast');
  const live = $('[data-live]');
  const screens = {
    start: $('[data-screen="start"]'),
    pause: $('[data-screen="pause"]'),
    end: $('[data-screen="end"]'),
  };
  $('[data-slow]').checked = reduceMotion;

  // ───────── renderer & scene ─────────
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, coarse ? 1.5 : 2));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.0;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(46, 1, 0.1, 120);
  const camBase = new THREE.Vector3();
  const camLook = new THREE.Vector3();
  // Far = whole beach in view; close = table as large as it can be with your paddle still in frame.
  const FRAMES = {
    wide: { far: { p: [0, 3.7, 3.25], l: [0, 0.5, -0.35], fov: 44 }, close: { p: [0, 2.1, 3.2], l: [0, 0.55, 0.0], fov: 38 } },
    square: { far: { p: [0, 4.2, 3.8], l: [0, 0.45, -0.25], fov: 52 }, close: { p: [0, 3.2, 3.9], l: [0, 0.55, -0.2], fov: 34 } },
    tall: { far: { p: [0, 4.3, 3.55], l: [0, 0.4, 0.25], fov: 56 }, close: { p: [0, 5.1, 2.0], l: [0, 0.55, -0.2], fov: 56 } },
  };
  const ZOOM_STEPS = [0, 0.34, 0.67, 1];
  const zoomKey = `${cfg.storageKey}:zoom`;
  let zoomIdx = 2;
  try { const z = parseInt(localStorage.getItem(zoomKey), 10); if (z >= 0 && z < ZOOM_STEPS.length) zoomIdx = z; } catch { /* storage blocked */ }
  let zoomCur = ZOOM_STEPS[zoomIdx];
  let frameKind = 'wide';
  const lerp = (a, b, t) => a + (b - a) * t;
  const zMax = () => lerp(P.PLAYER_Z.max, 1.75, zoomCur);
  function applyCamera() {
    const F = FRAMES[frameKind];
    camBase.set(...F.far.p.map((v, i) => lerp(v, F.close.p[i], zoomCur)));
    camLook.set(...F.far.l.map((v, i) => lerp(v, F.close.l[i], zoomCur)));
    const fov = lerp(F.far.fov, F.close.fov, zoomCur);
    if (Math.abs(camera.fov - fov) > 1e-4) { camera.fov = fov; camera.updateProjectionMatrix(); }
  }
  const world = buildScene(scene, renderer, { shadowSize: coarse ? 1024 : 2048 });

  // real paddles: one red side, one black; you see the red side of yours
  const you = makePaddle('#141414', '#c4221a');
  const champ = makePaddle('#141414', '#c4221a');
  scene.add(you.group, champ.group);

  const ballMesh = new THREE.Mesh(
    new THREE.SphereGeometry(P.R, 20, 14),
    new THREE.MeshPhysicalMaterial({ color: '#ff7d22', roughness: 0.55, sheen: 0.4, sheenColor: '#ffd0a0', emissive: '#ff5a00', emissiveIntensity: 0.08 }),
  );
  ballMesh.castShadow = true;
  const ballShadow = new THREE.Mesh(
    new THREE.CircleGeometry(P.R * 1.25, 20),
    new THREE.MeshBasicMaterial({ color: '#2a1608', transparent: true, opacity: 0.25, depthWrite: false }),
  );
  ballShadow.rotation.x = -Math.PI / 2;
  scene.add(ballMesh, ballShadow);

  const trail = [];
  for (let i = 0; i < 7; i++) {
    const m = new THREE.Mesh(
      new THREE.SphereGeometry(P.R * (0.9 - i * 0.09), 10, 8),
      new THREE.MeshBasicMaterial({ color: '#ffe2c4', transparent: true, opacity: 0, depthWrite: false }),
    );
    scene.add(m);
    trail.push(m);
  }
  const history = [];

  // sand puffs
  const PUFF_N = 28;
  const puffPos = new Float32Array(PUFF_N * 3);
  const puffVel = new Float32Array(PUFF_N * 3);
  const puffGeo = new THREE.BufferGeometry();
  puffGeo.setAttribute('position', new THREE.BufferAttribute(puffPos, 3));
  const puffs = new THREE.Points(puffGeo, new THREE.PointsMaterial({ color: '#e6dccf', size: 0.035, transparent: true, opacity: 0, depthWrite: false }));
  scene.add(puffs);
  let puffLife = 0;
  function puff(at) {
    if (reduceMotion) return;
    for (let i = 0; i < PUFF_N; i++) {
      puffPos[i * 3] = at.x;
      puffPos[i * 3 + 1] = 0.03;
      puffPos[i * 3 + 2] = at.z;
      const a = Math.random() * Math.PI * 2;
      const s = 0.4 + Math.random() * 0.9;
      puffVel[i * 3] = Math.cos(a) * s;
      puffVel[i * 3 + 1] = 0.8 + Math.random() * 1.2;
      puffVel[i * 3 + 2] = Math.sin(a) * s;
    }
    puffLife = 1;
  }

  const audio = createAudio();

  // ───────── state ─────────
  const S = {
    mode: 'start', // start | serve | rally | point | paused | end
    pausedFrom: null,
    you: 0, ai: 0, time: cfg.durationSec, rally: 0, bestRally: 0,
    server: 'player', pointsPlayed: 0, serveAt: 0, serveAuto: 0,
    lastHitter: null, bounces: { player: 0, ai: 0 }, winner: null, pointEndAt: 0,
    lastPoint: false, wind: 0, windTarget: 0, windNext: 0, slow: reduceMotion, smashShot: false,
  };
  const ball = { p: new THREE.Vector3(0, -5, 0), v: new THREE.Vector3(), forceNet: false, netDone: false, grounded: false, visible: false };
  const pad = { x: 0, z: 1.7, y: P.TOP + 0.18, tx: 0, tz: 1.7, vx: 0, vz: 0, flash: 0 };
  const opp = { x: 0, y: P.TOP + 0.18, planX: 0, planAt: 0, speed: 1.8, flash: 0 };
  const keys = { l: false, r: false, u: false, d: false, smash: false };
  let now = 0;
  let shake = 0;
  let boardDirty = true;
  let lastBoardSecond = -1;

  const speedMul = () => (S.slow ? 1.3 : 1);
  const playing = () => S.mode === 'serve' || S.mode === 'rally' || S.mode === 'point';

  // ───────── UI helpers ─────────
  let toastTimer = 0;
  function toast(text, big = false, ms = 1300) {
    toastEl.textContent = text;
    toastEl.classList.toggle('pp-big', big);
    toastEl.classList.add('pp-show');
    clearTimeout(toastTimer);
    if (ms) toastTimer = setTimeout(() => toastEl.classList.remove('pp-show'), ms);
  }
  function hideToast() { clearTimeout(toastTimer); toastEl.classList.remove('pp-show'); }
  function announce(text) { live.textContent = ''; setTimeout(() => { live.textContent = text; }, 30); }
  function show(name) {
    for (const [k, el] of Object.entries(screens)) el.hidden = k !== name;
    if (name) {
      const btn = screens[name].querySelector('.pp-primary');
      if (btn) setTimeout(() => btn.focus({ preventScroll: true }), 30);
    }
  }
  function updateHud() {
    $('[data-you]').textContent = S.you;
    $('[data-ai]').textContent = S.ai;
    $('[data-time]').textContent = fmtTime(S.time);
    $('[data-rally]').textContent = `Rally ${S.rally}`;
    $('.pp-meta').classList.toggle('pp-hurry', S.time <= 10);
  }
  function bestsHtml(rallyNew) {
    const b = best.get();
    const parts = [];
    if (b.rally) parts.push(`<span>${esc(c.yourBest)}: ${b.rally}${rallyNew ? `<span class="pp-new">${esc(c.newBest)}</span>` : ''}</span>`);
    if (cfg.rohitBestRally != null) parts.push(`<span>${esc(c.ownerBest)}: ${cfg.rohitBestRally}</span>`);
    return parts.join('');
  }
  function refreshStartBests() { $('[data-bests]').innerHTML = bestsHtml(false); }
  refreshStartBests();

  // ───────── game flow ─────────
  function startGame() {
    Object.assign(S, {
      you: 0, ai: 0, time: cfg.durationSec, rally: 0, bestRally: 0, server: 'player', pointsPlayed: 0,
      lastPoint: false, winner: null, slow: $('[data-slow]').checked, wind: 0, windTarget: 0, windNext: now + 4,
    });
    pad.tx = 0; pad.tz = 1.7; opp.x = 0;
    show(null);
    hud.hidden = false;
    zoomEl.hidden = false;
    container.classList.add('pp-playing');
    boardDirty = true;
    updateHud();
    beginServe();
  }

  function beginServe() {
    S.mode = 'serve';
    S.rally = 0;
    S.winner = null;
    S.lastHitter = null;
    S.bounces = { player: 0, ai: 0 };
    S.smashShot = false;
    Object.assign(ball, { forceNet: false, netDone: false, grounded: false, visible: true });
    ball.v.set(0, 0, 0);
    history.length = 0;
    if (S.server === 'player') {
      S.serveAuto = now + (cfg.debugAutoplay ? 0.5 : 3.5);
      toast(c.serveYou, false, 2600);
    } else {
      S.serveAt = now + 1.0;
      toast(c.serveChamp, false, 1000);
    }
    updateHud();
  }

  function onHit(who, smash) {
    S.lastHitter = who;
    S.bounces = { player: 0, ai: 0 };
    ball.netDone = false;
    ball.grounded = false;
    S.rally += 1;
    S.smashShot = who === 'player' && smash;
    S.mode = 'rally';
    audio.paddle(smash ? 1 : 0);
    if (who === 'player') pad.flash = 1; else opp.flash = 1;
    if (smash) {
      toast(c.smash, true, 700);
      if (!reduceMotion) shake = 0.035;
    }
    updateHud();
  }

  function playerHit(isServe) {
    const smash = !isServe && (pad.vz < -cfg.smashSpeed || keys.smash);
    const o = clamp((ball.p.x - pad.x) / P.REACH, -1, 1);
    const tx = isServe
      ? clamp(-pad.x * 0.3 + (Math.random() - 0.5) * 0.6, -0.6, 0.6)
      : o * 0.6 + ball.p.x * 0.25 + clamp(pad.vx * 0.09, -0.35, 0.35) + (Math.random() - 0.5) * 0.08;
    const tz = -(0.5 + Math.random() * 0.35 + (smash ? 0.22 : 0) + clamp(-pad.vz * 0.05, 0, 0.18));
    const T = (isServe ? 0.72 : smash ? 0.42 : 0.64 - Math.min(S.rally * 0.01, 0.12)) * speedMul();
    ball.forceNet = false;
    ball.v.copy(P.solveShot(ball.p, tx, tz, T, S.wind));
    hideToast();
    onHit('player', smash);

    // the champ reads the shot, with some error
    const pred = P.predictCross(ball, P.AI_Z, S.wind, -1);
    const err = (0.05 + 0.11 * Math.min(Math.abs(tx) / P.HALF_W, 1.3) + (smash ? 0.22 : 0)) * (S.slow ? 0.8 : 1);
    opp.planX = pred.x + gauss() * err;
    opp.planAt = now + Math.max(0.08, 0.17 - S.rally * 0.004);
    opp.speed = Math.min(1.7 + S.rally * 0.06, 3.0) * (smash ? 0.85 : 1) / (S.slow ? 1.1 : 1);
  }

  function aiHit(isServe) {
    const pressure = S.smashShot ? 1 : 0;
    const away = -Math.sign(pad.x || Math.random() - 0.5);
    let tx = clamp(away * (0.15 + Math.random() * 0.42) + (Math.random() - 0.5) * 0.25, -0.62, 0.62);
    let tz = 0.45 + Math.random() * 0.6;
    const T = (isServe ? 0.8 : 0.7 - Math.min(S.rally * 0.012, 0.2)) * speedMul();
    ball.forceNet = false;
    if (!isServe) {
      const r = Math.random();
      const pOut = 0.03 + pressure * 0.14 + Math.min(S.rally * 0.004, 0.06);
      const pNet = 0.02 + pressure * 0.06;
      if (r < pOut) {
        if (Math.random() < 0.5) tx = Math.sign(tx || 1) * (0.86 + Math.random() * 0.18);
        else tz = 1.42 + Math.random() * 0.15;
      } else if (r < pOut + pNet) {
        ball.forceNet = true;
      }
    }
    ball.v.copy(P.solveShot(ball.p, tx, tz, T, S.wind));
    onHit('ai', false);
    if (cfg.debugAutoplay) {
      const pr = P.predictCross(ball, 1.7, S.wind, 1);
      pad.tx = pr.x + (Math.random() - 0.5) * 0.24;
      pad.tz = 1.7;
    }
  }

  function decide(winner, why) {
    if (S.winner) return;
    S.winner = winner;
    S.mode = 'point';
    if (winner === 'player') S.you += 1; else S.ai += 1;
    S.bestRally = Math.max(S.bestRally, S.rally);
    S.pointEndAt = now + 1.25;
    audio.point(winner === 'player');
    const reason = c.reasons[why] ? ` · ${c.reasons[why]}` : '';
    toast((winner === 'player' ? c.pointYou : c.pointChamp) + reason, false, 1100);
    announce(`${winner === 'player' ? c.pointYou : c.pointChamp}. ${c.you} ${S.you}, ${c.opponent} ${S.ai}.`);
    if (!reduceMotion) shake = Math.max(shake, 0.015);
    boardDirty = true;
    updateHud();
  }

  function endGame() {
    S.mode = 'end';
    hud.hidden = true;
    zoomEl.hidden = true;
    hideToast();
    container.classList.remove('pp-playing');
    ball.visible = false;
    const b = best.get();
    const rallyNew = S.bestRally > (b.rally || 0);
    best.set({ rally: Math.max(b.rally || 0, S.bestRally), wins: (b.wins || 0) + (S.you > S.ai ? 1 : 0) });
    $('[data-end-title]').textContent = S.you > S.ai ? c.endWin : S.you < S.ai ? c.endLose : c.endDraw;
    $('[data-end-score]').innerHTML = `<span class="pp-you">${S.you}</span> : <span class="pp-them">${S.ai}</span>`;
    $('[data-end-rally]').textContent = `${c.longest}: ${S.bestRally}`;
    $('[data-end-bests]').innerHTML = bestsHtml(rallyNew);
    refreshStartBests();
    announce(`${$('[data-end-title]').textContent}. ${c.you} ${S.you}, ${c.opponent} ${S.ai}.`);
    show('end');
  }

  function pause() {
    if (!playing()) return;
    S.pausedFrom = S.mode;
    S.mode = 'paused';
    container.classList.remove('pp-playing');
    hideToast();
    show('pause');
  }
  function resume() {
    if (S.mode !== 'paused') return;
    S.mode = S.pausedFrom;
    container.classList.add('pp-playing');
    show(null);
    canvas.focus?.();
  }
  function exitGame() {
    S.mode = 'start';
    hud.hidden = true;
    zoomEl.hidden = true;
    hideToast();
    container.classList.remove('pp-playing');
    ball.visible = false;
    if (typeof cfg.onExit === 'function') {
      show('start');
      cfg.onExit();
    } else {
      show('start');
    }
  }

  // ───────── input ─────────
  const ray = new THREE.Raycaster();
  const ndc = new THREE.Vector2();
  const aimPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -(P.TOP + 0.12));
  const aimHit = new THREE.Vector3();
  function aim(e) {
    if (!playing() || cfg.debugAutoplay) return;
    const r = canvas.getBoundingClientRect();
    ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(ndc, camera);
    if (ray.ray.intersectPlane(aimPlane, aimHit)) {
      pad.tx = clamp(aimHit.x, -1.05, 1.05);
      pad.tz = clamp(aimHit.z - (e.pointerType === 'touch' ? cfg.touchOffset : 0), P.PLAYER_Z.min, zMax());
    }
  }
  function requestServe() {
    if (S.mode === 'serve' && S.server === 'player') playerHit(true);
  }
  const onPointerMove = (e) => aim(e);
  const onPointerDown = (e) => {
    if (!playing()) return;
    aim(e);
    if (e.pointerType === 'touch') canvas.setPointerCapture?.(e.pointerId);
    requestServe();
  };
  canvas.addEventListener('pointermove', onPointerMove);
  canvas.addEventListener('pointerdown', onPointerDown);

  const keyMap = { ArrowLeft: 'l', a: 'l', A: 'l', ArrowRight: 'r', d: 'r', D: 'r', ArrowUp: 'u', w: 'u', W: 'u', ArrowDown: 'd', s: 'd', S: 'd' };
  const onKeyDown = (e) => {
    if (e.key === 'Escape' || e.key === 'p' || e.key === 'P') {
      if (playing()) { pause(); e.preventDefault(); } else if (S.mode === 'paused') { resume(); e.preventDefault(); }
      return;
    }
    if (!playing()) return;
    if (e.key === '+' || e.key === '=') { setZoom(zoomIdx + 1); e.preventDefault(); return; }
    if (e.key === '-' || e.key === '_') { setZoom(zoomIdx - 1); e.preventDefault(); return; }
    if (keyMap[e.key]) { keys[keyMap[e.key]] = true; e.preventDefault(); }
    if (e.key === ' ' || e.code === 'Space') {
      e.preventDefault();
      if (S.mode === 'serve' && S.server === 'player') requestServe();
      else keys.smash = true;
    }
  };
  const onKeyUp = (e) => {
    if (keyMap[e.key]) keys[keyMap[e.key]] = false;
    if (e.key === ' ' || e.code === 'Space') keys.smash = false;
  };
  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);

  $('[data-play]').addEventListener('click', startGame);
  $('[data-again]').addEventListener('click', startGame);
  $('[data-skip]').addEventListener('click', exitGame);
  $('[data-back]').addEventListener('click', exitGame);
  $('[data-quit]').addEventListener('click', exitGame);
  $('[data-quit2]').addEventListener('click', exitGame);
  $('[data-resume]').addEventListener('click', resume);
  $('[data-pause]').addEventListener('click', () => (S.mode === 'paused' ? resume() : pause()));
  const zoomEl = $('.pp-zoom');
  const zin = $('[data-zoom-in]');
  const zout = $('[data-zoom-out]');
  function setZoom(i) {
    zoomIdx = clamp(i, 0, ZOOM_STEPS.length - 1);
    try { localStorage.setItem(zoomKey, String(zoomIdx)); } catch { /* storage blocked */ }
    if (reduceMotion) zoomCur = ZOOM_STEPS[zoomIdx];
    zin.setAttribute('aria-disabled', String(zoomIdx === ZOOM_STEPS.length - 1));
    zout.setAttribute('aria-disabled', String(zoomIdx === 0));
  }
  zin.addEventListener('click', () => setZoom(zoomIdx + 1));
  zout.addEventListener('click', () => setZoom(zoomIdx - 1));
  setZoom(zoomIdx);
  const soundBtn = $('[data-sound]');
  const setSound = (on) => {
    audio.set(on);
    soundBtn.setAttribute('aria-pressed', String(on));
    $('[data-sound-text]').textContent = on ? 'Sound on' : 'Sound off';
  };
  soundBtn.addEventListener('click', () => setSound(!audio.on));
  setSound(!cfg.startMuted);

  // ───────── per-frame update ─────────
  const events = [];
  function update(dt) {
    now += dt;

    // breeze
    if (now > S.windNext) {
      S.windTarget = (Math.random() - 0.5) * 2 * cfg.wind;
      S.windNext = now + 5 + Math.random() * 4;
    }
    S.wind += (S.windTarget - S.wind) * Math.min(1, dt * 0.8);

    if (S.mode === 'paused' || S.mode === 'start' || S.mode === 'end') return;

    // timer
    S.time -= dt;
    if (S.time <= 0) {
      S.time = 0;
      if (S.mode === 'serve') { endGame(); return; }
      if (!S.lastPoint) { S.lastPoint = true; toast(c.lastPoint, false, 1200); }
    }

    // paddle
    if (keys.l || keys.r || keys.u || keys.d) {
      pad.tx = clamp(pad.tx + ((keys.r ? 1 : 0) - (keys.l ? 1 : 0)) * 2.4 * dt, -1.05, 1.05);
      pad.tz = clamp(pad.tz + ((keys.d ? 1 : 0) - (keys.u ? 1 : 0)) * 1.6 * dt, P.PLAYER_Z.min, zMax());
    }
    pad.tz = Math.min(pad.tz, zMax());
    const k = 1 - Math.exp(-dt * 26);
    const nx = pad.x + (pad.tx - pad.x) * k;
    const nz = pad.z + (pad.tz - pad.z) * k;
    pad.vx += ((nx - pad.x) / dt - pad.vx) * 0.35;
    pad.vz += ((nz - pad.z) / dt - pad.vz) * 0.35;
    pad.x = nx;
    pad.z = nz;

    // champ
    const incoming = S.mode === 'rally' && S.lastHitter === 'player';
    let tgt = incoming ? (now >= opp.planAt ? opp.planX : opp.x) : S.mode === 'serve' && S.server === 'ai' ? opp.x : 0;
    tgt = clamp(tgt, -1.0, 1.0);
    const sp = incoming ? opp.speed : 0.8;
    opp.x += clamp(tgt - opp.x, -sp * dt, sp * dt);

    // serve
    if (S.mode === 'serve') {
      if (S.server === 'player') {
        ball.p.set(pad.x, P.TOP + 0.26 + Math.sin(now * 4) * 0.02, pad.z - 0.07);
        if (now >= S.serveAuto) playerHit(true);
      } else {
        ball.p.set(opp.x, P.TOP + 0.24 + Math.sin(now * 4) * 0.02, P.AI_Z + 0.07);
        if (now >= S.serveAt) aiHit(true);
      }
    }

    // ball physics in small steps
    if (S.mode === 'rally' || S.mode === 'point') {
      const steps = 4;
      const h = dt / steps;
      for (let s = 0; s < steps; s++) {
        events.length = 0;
        const prevZ = P.stepBall(ball, h, S.wind, events);
        for (const e of events) handleEvent(e);
        if (S.mode === 'rally' && !S.winner) {
          if (S.lastHitter === 'ai' && prevZ < pad.z && ball.p.z >= pad.z) {
            if (S.bounces.player === 0) decide('player', 'out');
            else if (Math.abs(ball.p.x - pad.x) <= P.REACH && ball.p.y > P.TOP - 0.12 && ball.p.y < P.TOP + 1.05) playerHit(false);
            else decide('ai', 'miss');
          } else if (S.lastHitter === 'player' && prevZ > P.AI_Z && ball.p.z <= P.AI_Z) {
            if (S.bounces.ai === 0) decide('ai', 'out');
            else if (Math.abs(ball.p.x - opp.x) <= P.REACH_AI && ball.p.y > P.TOP - 0.12 && ball.p.y < P.TOP + 1.05) aiHit(false);
            else decide('player', 'miss');
          }
        }
      }
      history.unshift(ball.p.clone());
      if (history.length > trail.length * 2) history.pop();
    }

    if (S.mode === 'point' && now >= S.pointEndAt) {
      S.pointsPlayed += 1;
      if (S.time <= 0) { endGame(); return; }
      S.server = Math.floor(S.pointsPlayed / 2) % 2 === 0 ? 'player' : 'ai';
      beginServe();
    }

    const sec = Math.ceil(S.time);
    if (sec !== lastBoardSecond) { lastBoardSecond = sec; boardDirty = true; updateHud(); }
  }

  function handleEvent(e) {
    if (e.type === 'bounce') {
      audio.table();
      if (S.mode !== 'rally' || S.winner) return;
      const recv = other(S.lastHitter);
      if (e.side === S.lastHitter) decide(recv, 'own');
      else {
        S.bounces[recv] += 1;
        if (S.bounces[recv] >= 2) decide(S.lastHitter, 'double');
      }
    } else if (e.type === 'net') {
      audio.net();
      if (S.mode === 'rally' && !S.winner) decide(other(S.lastHitter), 'net');
    } else if (e.type === 'ground') {
      audio.sand();
      puff(ball.p);
      if (S.mode === 'rally' && !S.winner) {
        const recv = other(S.lastHitter);
        decide(S.bounces[recv] >= 1 ? S.lastHitter : recv, S.bounces[recv] >= 1 ? 'miss' : 'out');
      }
      if (S.winner) S.pointEndAt = Math.min(S.pointEndAt, now + 0.6);
    }
  }

  // ───────── visuals ─────────
  function render(dt) {
    world.update(now, dt, S.wind);

    if (boardDirty) {
      drawBoard(world.board.tex, { you: S.you, ai: S.ai, time: fmtTime(S.time), rally: S.rally, youLabel: c.you, aiLabel: c.opponent });
      boardDirty = false;
    }

    // paddles follow the ball height when it is coming their way
    const toYou = ball.visible && ball.v.z > 0 && ball.p.z > 0;
    const toChamp = ball.visible && ball.v.z < 0 && ball.p.z < 0;
    const yk = 1 - Math.exp(-dt * 12);
    pad.y += ((toYou ? clamp(ball.p.y, P.TOP + 0.06, P.TOP + 0.75) : P.TOP + 0.2) - pad.y) * yk;
    opp.y += ((toChamp ? clamp(ball.p.y, P.TOP + 0.06, P.TOP + 0.75) : P.TOP + 0.2) - opp.y) * yk;

    you.group.position.set(pad.x, pad.y, pad.z);
    // tilt the bats back toward the camera so their faces read from above, more as the view steepens
    const lean = Math.atan2(camBase.y - camLook.y, camBase.z - camLook.z) * 0.6;
    you.head.rotation.set(-lean + clamp(pad.vz * 0.06, -0.5, 0.3), 0, clamp(-pad.vx * 0.12, -0.6, 0.6));
    champ.group.position.set(opp.x, opp.y, P.AI_Z - 0.02);
    champ.group.rotation.y = Math.PI;
    champ.head.rotation.x = lean * 0.7;
    pad.flash = Math.max(0, pad.flash - dt * 5);
    opp.flash = Math.max(0, opp.flash - dt * 5);
    you.setFlash(pad.flash);
    champ.setFlash(opp.flash);

    ballMesh.visible = ball.visible;
    ballShadow.visible = ball.visible;
    if (ball.visible) {
      ballMesh.position.copy(ball.p);
      const overTable = Math.abs(ball.p.x) <= P.HALF_W && Math.abs(ball.p.z) <= P.HALF_L && ball.p.y > P.TOP;
      const base = overTable ? P.TOP + 0.003 : 0.008;
      const hgt = Math.max(0, ball.p.y - base);
      ballShadow.position.set(ball.p.x + hgt * 0.15, base, ball.p.z);
      ballShadow.scale.setScalar(1 + hgt * 1.4);
      ballShadow.material.opacity = clamp(0.32 - hgt * 0.25, 0.06, 0.32);
    }
    const speed = ball.v.length();
    trail.forEach((m, i) => {
      const hp = history[i * 2 + 1];
      m.visible = !!hp && ball.visible && (S.mode === 'rally' || S.mode === 'point') && !reduceMotion;
      if (m.visible) {
        m.position.copy(hp);
        m.material.opacity = clamp((speed - 4.5) / 4, 0, 0.5) * (1 - i / trail.length);
      }
    });

    if (puffLife > 0) {
      puffLife -= dt * 1.4;
      for (let i = 0; i < PUFF_N; i++) {
        puffVel[i * 3 + 1] -= 4 * dt;
        puffPos[i * 3] += puffVel[i * 3] * dt;
        puffPos[i * 3 + 1] = Math.max(0.01, puffPos[i * 3 + 1] + puffVel[i * 3 + 1] * dt);
        puffPos[i * 3 + 2] += puffVel[i * 3 + 2] * dt;
      }
      puffGeo.attributes.position.needsUpdate = true;
      puffs.material.opacity = Math.max(0, puffLife) * 0.8;
    }

    const zt = ZOOM_STEPS[zoomIdx];
    if (zoomCur !== zt) {
      zoomCur += (zt - zoomCur) * (1 - Math.exp(-dt * 7));
      if (Math.abs(zt - zoomCur) < 0.002) zoomCur = zt;
    }
    applyCamera();
    shake = Math.max(0, shake - dt * 0.12);
    camera.position.copy(camBase);
    if (shake > 0) camera.position.add(new THREE.Vector3((Math.random() - 0.5) * shake, (Math.random() - 0.5) * shake, 0));
    camera.lookAt(camLook);
    renderer.render(scene, camera);
  }

  // ───────── layout & loop ─────────
  function layout() {
    const w = Math.max(1, container.clientWidth);
    const h = Math.max(1, container.clientHeight);
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    frameKind = camera.aspect < 0.75 ? 'tall' : camera.aspect < 1.25 ? 'square' : 'wide';
    camera.fov = 0;
    applyCamera();
  }
  const ro = new ResizeObserver(layout);
  ro.observe(container);
  layout();

  let inView = true;
  let raf = 0;
  let last = performance.now();
  function frame(t) {
    raf = 0;
    const dt = Math.min(0.05, (t - last) / 1000);
    last = t;
    if (cfg.debugAutoplay && S.mode === 'start') startGame();
    update(dt);
    render(dt);
    if (inView && !document.hidden) raf = requestAnimationFrame(frame);
  }
  function wake() {
    if (!raf && inView && !document.hidden) { last = performance.now(); raf = requestAnimationFrame(frame); }
  }
  const io = new IntersectionObserver(([e]) => {
    inView = e.isIntersecting && e.intersectionRatio > 0.25;
    if (!inView) pause(); else wake();
  }, { threshold: [0, 0.25, 0.5] });
  io.observe(container);
  const onVis = () => { if (document.hidden) pause(); else wake(); };
  document.addEventListener('visibilitychange', onVis);
  wake();

  if (cfg.debugAutoplay) {
    container.__pp = { S, ball, pad, opp };
  }

  return {
    pause,
    destroy() {
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
      document.removeEventListener('visibilitychange', onVis);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      audio.destroy();
      renderer.dispose();
      container.innerHTML = '';
      container.classList.remove('pp-root', 'pp-playing');
    },
  };
}
