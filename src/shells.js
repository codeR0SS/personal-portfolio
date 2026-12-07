import * as THREE from 'three';
import { ParametricGeometry } from 'three/examples/jsm/geometries/ParametricGeometry.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

// Procedural, physically-lit seashells and starfish for the sand page. No model or image files:
// geometry is parametric, colour/bump maps are painted on canvases, and reflections come from an
// image-based environment. Layout: a heap in the centre that spreads into a rough ring on scroll.

function rng(seed) { // deterministic, so everything looks identical on every load
  return () => { seed |= 0; seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const TAU = Math.PI * 2, clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const mkCanvas = (w, h) => Object.assign(document.createElement('canvas'), { width: w, height: h });
function toTex(c, srgb) {
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.anisotropy = 8; t.needsUpdate = true; return t;
}
function speckle(x, W, H, r, n, cols, sz = 2.4) { // fine grain
  for (let i = 0; i < n; i++) { x.fillStyle = cols[(r() * cols.length) | 0]; x.fillRect(r() * W, r() * H, 1 + r() * sz, 1 + r() * sz); }
}

// ───────────────────────── scallop / cockle ─────────────────────────
const PALETTES = {
  cream: { hinge: '#e4b085', mid: '#f2d9bd', rim: '#fbf4e8', ray: [224, 140, 84], rayA: 0.55 },
  rose:  { hinge: '#d68a80', mid: '#efc6bb', rim: '#fbeee8', ray: [208, 104, 96], rayA: 0.6 },
  amber: { hinge: '#7d3d22', mid: '#c4854e', rim: '#ecd3ae', ray: [116, 56, 28], rayA: 0.7 },
  white: { hinge: '#eadccb', mid: '#f7efe3', rim: '#fffaf1', ray: [226, 184, 142], rayA: 0.3 },
};
const SHELL_TEX = {};
function scallopTextures(name, ribs, seed) {
  const key = name + ribs; if (SHELL_TEX[key]) return SHELL_TEX[key];
  const P = PALETTES[name], W = 1024, H = 1024, r = rng(seed);
  // x = across the fan, y = hinge (bottom) → rim (top)
  const c = mkCanvas(W, H), x = c.getContext('2d');
  const g = x.createLinearGradient(0, H, 0, 0); g.addColorStop(0, P.hinge); g.addColorStop(0.38, P.mid); g.addColorStop(1, P.rim);
  x.fillStyle = g; x.fillRect(0, 0, W, H);
  const [R, G, B] = P.ray, seg = 48;
  for (let k = 0; k <= ribs; k++) {
    const cx = (k / ribs) * W, w = W / ribs, a0 = P.rayA * (0.4 + r() * 0.9), reach = 0.35 + r() * 0.65;
    for (let s = 0; s < seg; s++) {
      const y0 = (s / seg) * H;
      const fade = clamp(1 - Math.max(0, (1 - y0 / H) - reach * 0.55) * 1.5, 0.1, 1); // rays thin out toward the hinge side of their reach
      const gg = x.createLinearGradient(cx - w / 2, 0, cx + w / 2, 0);
      const a = a0 * fade * (0.5 + 0.5 * (y0 / H));
      gg.addColorStop(0, `rgba(${R},${G},${B},0)`); gg.addColorStop(0.5, `rgba(${R},${G},${B},${a})`); gg.addColorStop(1, `rgba(${R},${G},${B},0)`);
      x.fillStyle = gg; x.fillRect(cx - w / 2, y0, w, H / seg + 1);
    }
    if (k < ribs) { x.fillStyle = 'rgba(70,42,22,0.2)'; x.fillRect(((k + 0.5) / ribs) * W - 1.5, 0, 3, H); } // groove shadow
  }
  for (let y = H * 0.01; y < H; y += 5 + r() * 16) { // growth lamellae
    x.fillStyle = r() < 0.5 ? `rgba(80,48,24,${0.05 + r() * 0.12})` : `rgba(255,255,255,${0.06 + r() * 0.14})`;
    x.fillRect(0, y, W, 1 + r() * 2.6);
  }
  speckle(x, W, H, r, 36000, ['rgba(255,255,255,.07)', 'rgba(70,45,25,.07)', 'rgba(150,100,60,.05)']);
  for (let i = 0; i < 14; i++) { x.fillStyle = `rgba(90,55,30,${0.04 + r() * 0.05})`; x.beginPath(); x.ellipse(r() * W, r() * H, 20 + r() * 60, 8 + r() * 24, r() * 3, 0, TAU); x.fill(); } // mottling

  const b = mkCanvas(W, H), y2 = b.getContext('2d');
  y2.fillStyle = '#808080'; y2.fillRect(0, 0, W, H);
  for (let k = 0; k <= ribs; k++) {
    const cx = (k / ribs) * W, w = W / ribs, gg = y2.createLinearGradient(cx - w / 2, 0, cx + w / 2, 0);
    gg.addColorStop(0, '#2c2c2c'); gg.addColorStop(0.5, '#efefef'); gg.addColorStop(1, '#2c2c2c');
    y2.fillStyle = gg; y2.fillRect(cx - w / 2, 0, w, H);
  }
  for (let y = 0; y < H; y += 5 + r() * 16) { y2.fillStyle = r() < 0.5 ? 'rgba(0,0,0,.28)' : 'rgba(255,255,255,.28)'; y2.fillRect(0, y, W, 1 + r() * 3); }
  speckle(y2, W, H, r, 30000, ['rgba(255,255,255,.15)', 'rgba(0,0,0,.15)']);
  return (SHELL_TEX[key] = { map: toTex(c, true), bump: toTex(b, false) });
}

// Fan-shaped scallop: real rib ridges, scalloped rim, hinge "ears", and a concave nacre interior.
function scallopGeo({ fan, ribs, height }) {
  const fn = (u, v, t) => { // u = across the fan, v = hinge → rim
    const a = (u - 0.5) * fan;
    const rib = Math.pow(Math.abs(Math.cos(u * ribs * Math.PI)), 0.6);        // 1 on a ridge, 0 in a groove
    const rEdge = 1 - 0.075 * (1 - rib);                                       // scalloped rim
    const rad = v * rEdge;
    const side = 1 - Math.pow(Math.abs(a / (fan / 2)), 2.2) * 0.62;
    const wing = Math.pow(Math.max(0, 1 - v / 0.27), 2) * clamp((Math.abs(a) / (fan / 2) - 0.3) / 0.7); // hinge ears
    let y = height * Math.pow(v, 0.78) * side * (1 - 0.32 * v * v);
    y += 0.055 * v * (rib - 0.5) * (0.4 + v) + 0.005 * Math.sin(v * 80 + u * 4) * v; // ridges + lamellae
    y *= 1 - 0.75 * wing;
    y += 0.06 * Math.pow(v, 5) * rib;                                          // rim flares slightly at each ridge
    const x = rad * Math.sin(a) + Math.sign(a) * 0.3 * wing;
    t.set(x, y, -rad * Math.cos(a) + 0.5 - 0.02 * wing);
  };
  return new ParametricGeometry(fn, 160, 70);
}

// Tall spiral (whelk / turret shell): standard sea-shell parametric surface, banded along the spiral.
function whelkGeo(turns) {
  const a = 0.2, b = 1.55, c = 0.1;
  const fn = (uu, vv, t) => {
    const u = uu * TAU, v = vv * TAU, k = 1 - v / TAU;
    t.set(a * k * Math.cos(turns * v) * (1 + Math.cos(u)) + c * Math.cos(turns * v), a * k * Math.sin(turns * v) * (1 + Math.cos(u)) + c * Math.sin(turns * v), b * vv + a * k * Math.sin(u));
  };
  const g = new ParametricGeometry(fn, 40, 260);
  const uv = g.attributes.uv, col = [], cc = new THREE.Color(), cream = new THREE.Color('#f3e6d2'), brown = new THREE.Color('#a8683f');
  for (let i = 0; i < uv.count; i++) {
    const v = uv.getY(i), band = 0.5 + 0.5 * Math.sin(v * TAU * turns + uv.getX(i) * 6);
    cc.copy(cream).lerp(brown, 0.18 + 0.4 * Math.pow(band, 3) + 0.15 * v);
    col.push(cc.r, cc.g, cc.b);
  }
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.rotateY(Math.PI / 2); g.scale(0.9, 0.9, 0.9); g.computeBoundingBox(); // lay it on its side
  const bb = g.boundingBox; g.translate(-(bb.min.x + bb.max.x) / 2, -bb.min.y, -(bb.min.z + bb.max.z) / 2);
  return g;
}

function ground(group) { const b = new THREE.Box3().setFromObject(group); group.position.y -= b.min.y; }

const NACRE = new THREE.MeshPhysicalMaterial({ color: '#f2e9df', roughness: 0.26, clearcoat: 0.9, clearcoatRoughness: 0.18, iridescence: 0.7, iridescenceIOR: 1.4, iridescenceThicknessRange: [180, 520], side: THREE.BackSide });
function shellObject({ pal, fan = 2.0, ribs = 11, height = 0.5, open = false, seed = 1 }) {
  const { map, bump } = scallopTextures(pal, ribs, seed);
  const geo = scallopGeo({ fan, ribs, height });
  const outer = new THREE.Mesh(geo, new THREE.MeshPhysicalMaterial({ map, bumpMap: bump, bumpScale: 3.2, roughness: 0.5, clearcoat: 0.28, clearcoatRoughness: 0.45, sheen: 0.4, sheenColor: new THREE.Color('#fff2e2'), side: THREE.FrontSide }));
  const inner = new THREE.Mesh(geo, NACRE);
  outer.castShadow = inner.castShadow = true;
  const g = new THREE.Group(); g.add(outer, inner);
  if (open) g.rotation.x = Math.PI; // cup up → shows the pearly interior
  const holder = new THREE.Group(); holder.add(g); ground(holder);
  return holder;
}
function whelkObject() {
  const m = new THREE.Mesh(whelkGeo(3.6), new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.42, clearcoat: 0.5, clearcoatRoughness: 0.3, side: THREE.DoubleSide }));
  m.castShadow = true; const g = new THREE.Group(); g.add(m); return g;
}

// ───────────────────────── starfish ─────────────────────────
let STAR_TEX;
function starTextures() {
  if (STAR_TEX) return STAR_TEX;
  const W = 1024, H = 1024, r = rng(23), Y = (v) => (1 - v) * H;
  const c = mkCanvas(W, H), x = c.getContext('2d');
  const g = x.createLinearGradient(0, H, 0, 0); g.addColorStop(0, '#a93a1c'); g.addColorStop(0.25, '#c9582a'); g.addColorStop(0.7, '#e0782f'); g.addColorStop(1, '#ec9448');
  x.fillStyle = g; x.fillRect(0, 0, W, H);
  const b = mkCanvas(W, H), y2 = b.getContext('2d'); y2.fillStyle = '#7c7c7c'; y2.fillRect(0, 0, W, H);
  for (let i = 0; i < 70; i++) { x.fillStyle = `rgba(${r() < 0.5 ? '120,40,18' : '250,200,140'},${0.06 + r() * 0.1})`; x.beginPath(); x.ellipse(r() * W, r() * H, 14 + r() * 60, 8 + r() * 30, r() * 3, 0, TAU); x.fill(); } // mottling
  speckle(x, W, H, r, 60000, ['rgba(255,235,200,.16)', 'rgba(110,35,15,.16)', 'rgba(255,170,90,.12)'], 3);
  speckle(y2, W, H, r, 70000, ['rgba(255,255,255,.22)', 'rgba(0,0,0,.22)'], 3);
  const dot = (ctx, cx, cy, rad, fill, glow) => { const gg = ctx.createRadialGradient(cx, cy, 0, cx, cy, rad); gg.addColorStop(0, fill); gg.addColorStop(1, glow); ctx.fillStyle = gg; ctx.beginPath(); ctx.arc(cx, cy, rad, 0, TAU); ctx.fill(); };
  for (let k = 0; k <= 5; k++) { // tubercle rows along each arm (arm k sits at u = k/5)
    const u0 = (k / 5) * W;
    for (let v = 0.1; v < 0.985; v += 0.03) {
      const wob = 1 - 0.45 * v, spread = 1 / (0.28 + v);
      for (const [o, rs, tone] of [[0, 1.5, 0], [-0.011, 1.0, 1], [0.011, 1.0, 1], [-0.024, 0.8, 1], [0.024, 0.8, 1]]) {
        if (v > 0.8 && Math.abs(o) > 0.015) continue;
        const cx = u0 + o * spread * W * 0.55 + (r() - 0.5) * 2, cy = Y(v) + (r() - 0.5) * 2, rad = (4.2 * rs * wob + 0.8) * (0.9 + r() * 0.3);
        dot(x, cx + 1.5, cy + 2, rad * 1.15, 'rgba(70,20,8,.45)', 'rgba(70,20,8,0)');
        dot(x, cx, cy, rad, tone ? '#f6d7b0' : '#fff0d8', 'rgba(250,200,150,0)');
        dot(y2, cx, cy, rad * 1.3, '#ffffff', 'rgba(255,255,255,0)');
      }
    }
  }
  dot(x, 0.1 * W, Y(0.1), 18, '#f8e6c8', 'rgba(248,230,200,0)'); dot(y2, 0.1 * W, Y(0.1), 24, '#ffffff', 'rgba(255,255,255,0)'); // madreporite
  return (STAR_TEX = { map: toTex(c, true), bump: toTex(b, false) });
}
function starfishObject(twist, bend) {
  const fn = (u, v, t) => {
    const th = u * TAU, lobe = Math.abs(Math.cos(2.5 * th));
    const r = 0.2 + 0.8 * Math.pow(lobe, 2.4);
    const th2 = th + twist * v * v + bend * v * Math.sin(5 * th + 1.3);
    const rad = v * r;
    const arm = 0.5 + 0.5 * Math.pow(lobe, 0.9);
    const y = 0.15 * Math.sqrt(Math.max(0, 1 - Math.pow(v, 2.4))) * arm + 0.1 * Math.exp(-v * v * 26) + 0.012 * Math.sin(v * 40) * lobe;
    t.set(rad * Math.cos(th2), y, rad * Math.sin(th2));
  };
  const geo = new ParametricGeometry(fn, 220, 90);
  const { map, bump } = starTextures();
  const m = new THREE.Mesh(geo, new THREE.MeshPhysicalMaterial({ map, bumpMap: bump, bumpScale: 4.5, roughness: 0.82, sheen: 0.15, sheenColor: new THREE.Color('#ff9a50'), sheenRoughness: 0.7, side: THREE.DoubleSide }));
  m.castShadow = true; const g = new THREE.Group(); g.add(m); return g;
}

// [kind, size, palette, extras]   → 15 pieces
const PLAN = [
  ['scallop', 1.0, 'cream'], ['star', 1.05], ['whelk', 0.95], ['scallop', 0.8, 'rose'], ['star', 0.46], ['scallop', 0.95, 'white', { open: true }],
  ['scallop', 1.1, 'amber'], ['star', 0.85], ['whelk', 0.72], ['cockle', 0.78, 'cream'], ['star', 0.42], ['scallop', 1.0, 'cream', { open: true }],
  ['cockle', 0.92, 'amber'], ['star', 0.95], ['scallop', 0.72, 'rose'],
];

// soft contact shadow ("ambient occlusion") painted once, reused under every piece
function blobTexture() {
  const c = mkCanvas(128, 128), x = c.getContext('2d'), g = x.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, 'rgba(0,0,0,.9)'); g.addColorStop(0.45, 'rgba(0,0,0,.35)'); g.addColorStop(1, 'rgba(0,0,0,0)');
  x.fillStyle = g; x.fillRect(0, 0, 128, 128); return new THREE.CanvasTexture(c);
}

export function createShells(canvas) {
  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });
  renderer.setClearColor(0x000000, 0);
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 0.92;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const scene = new THREE.Scene();
  const pm = new THREE.PMREMGenerator(renderer);
  scene.environment = pm.fromScene(new RoomEnvironment(), 0.02).texture; scene.environmentIntensity = 0.45; // reflections for the pearly interiors and clearcoat
  const FOV = 32, HEIGHT = 14;
  const cam = new THREE.PerspectiveCamera(FOV, 1, 1, 60); cam.up.set(0, 0, -1);

  scene.add(new THREE.HemisphereLight('#fff4e0', '#c9a97a', 0.3));
  const sun = new THREE.DirectionalLight('#fff0d8', 2.0);
  sun.position.set(5, 12, -4); // upper right of screen → shadows fall to the lower left
  sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.radius = 4; sun.shadow.bias = -0.0003; sun.shadow.normalBias = 0.02;
  scene.add(sun);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(40, 40), new THREE.ShadowMaterial({ opacity: 0.5, color: '#4a3016' }));
  floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);
  const blobTex = blobTexture(), blobGeo = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);

  const rand = rng(11);
  const items = PLAN.map(([kind, size, pal, ex = {}], i) => {
    let obj;
    if (kind === 'star') obj = starfishObject((rand() - 0.5) * 0.5, (rand() - 0.5) * 0.18);
    else if (kind === 'whelk') obj = whelkObject();
    else if (kind === 'cockle') obj = shellObject({ pal, fan: 2.7, ribs: 15, height: 0.62, seed: 40 + i });
    else obj = shellObject({ pal, fan: 2.05 + rand() * 0.2, ribs: 11 + (i % 3), height: 0.5, open: ex.open, seed: 60 + i });
    const root = new THREE.Group(); root.add(obj); scene.add(root);
    const blob = new THREE.Mesh(blobGeo, new THREE.MeshBasicMaterial({ map: blobTex, transparent: true, depthWrite: false, opacity: 0.5, color: '#3b240f' }));
    blob.position.y = 0.004; blob.renderOrder = 1; scene.add(blob);
    const ang = (i / PLAN.length) * TAU + (rand() - 0.5) * 0.3;
    const pr = Math.sqrt(rand()), pa = rand() * TAU;
    return { root, blob, size, ang, rad: 0.92 + rand() * 0.2 + (rand() > 0.8 ? 0.12 : 0), spin: rand() * TAU, tiltX: (rand() - 0.5) * 0.16, tiltZ: (rand() - 0.5) * 0.16, delay: i * 0.085,
      px: Math.cos(pa) * pr, pz: Math.sin(pa) * pr, pileTX: (rand() - 0.5) * 0.12, pileTZ: (rand() - 0.5) * 0.12, extra: (rand() - 0.5) * 5, stag: (i % 5) * 0.045, stack: i, kind };
  });

  let base = 1, mx = 0, my = 0, t0 = 0, visible = false, active = true, looping = false;
  function resize() {
    const w = innerWidth, h = innerHeight;
    renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 1.75)); renderer.setSize(w, h, false);
    cam.aspect = w / h; cam.updateProjectionMatrix();
    const halfH = Math.tan((FOV / 2) * Math.PI / 180) * HEIGHT, halfW = halfH * cam.aspect;
    base = Math.min(halfW, halfH);
    const ext = Math.max(halfW, halfH) + 2, sc = sun.shadow.camera;
    sc.left = -ext; sc.right = ext; sc.top = ext; sc.bottom = -ext; sc.updateProjectionMatrix();
    const ring = base * 0.86, stretch = Math.min(1.55, Math.max(1, cam.aspect * 0.85));
    items.forEach((it) => {
      const u = it.root.userData;
      u.s = base * 0.21 * it.size;
      u.fx = Math.cos(it.ang) * ring * it.rad * stretch; u.fz = Math.sin(it.ang) * ring * it.rad; // spread-out spot
      u.px = it.px * base * 0.2; u.pz = it.pz * base * 0.2;                                       // spot in the heap
    });
    // heap: each piece rests on the one below with real clearance (cumulative thickness), so nothing pokes through
    let layer = 0; items.forEach((it) => { const u = it.root.userData; u.py = layer; layer += u.s * 0.3; });
  }
  addEventListener('resize', resize); resize();
  addEventListener('pointermove', (e) => { if (e.pointerType === 'touch') return; mx = (e.clientX / innerWidth) * 2 - 1; my = (e.clientY / innerHeight) * 2 - 1; });

  const ease = (x) => 1 - Math.pow(1 - x, 3), easeIO = (x) => x * x * (3 - 2 * x), lerp = (a, b, t) => a + (b - a) * t;
  let P = 0, T = 0, prev = 0, zeroAt = performance.now();
  const touch = matchMedia('(pointer: coarse)').matches;          // follow a finger more tightly (as main.js does)
  function frame(now) {
    if (!active) { looping = false; return; }                    // off screen: stop rendering until setActive(true)
    const dt = Math.min(0.05, (now - (prev || now)) / 1000); prev = now;
    P += (T - P) * Math.min(1, dt * (touch ? 9 : 5));
    const t = (now - t0) / 1000;
    items.forEach((it) => {
      const d = ease(clamp((t - it.delay) / 1.3));           // first drop onto the sand
      const q = easeIO(clamp((P - it.stag) / 0.62));          // heap → spread, driven by scroll
      const { s, fx, fz, px, pz, py } = it.root.userData, r = it.root;
      const lift = (1 - d) * 1.6 + Math.sin(q * Math.PI) * s * 1.1;
      r.visible = it.blob.visible = d > 0;
      r.scale.setScalar(s * (0.88 + 0.12 * d) * (1 + 0.12 * Math.sin(q * Math.PI)));
      const x = lerp(px, fx, q), z = lerp(pz, fz, q);
      r.position.set(x, lift + s * 0.02 + py * (1 - q), z);
      r.rotation.set(lerp(it.pileTX, it.tiltX, q) * d, it.spin + (1 - d) * 0.7 + q * it.extra, lerp(it.pileTZ, it.tiltZ, q) * d);
      const k = clamp(lift / (s * 1.6)); // contact shadow shrinks and fades as the piece lifts
      it.blob.position.set(x - s * 0.08, 0.004, z + s * 0.08);
      it.blob.scale.set(s * 2.3 * (1 + k * 0.5), 1, s * 2.0 * (1 + k * 0.5));
      it.blob.material.opacity = 0.55 * (1 - 0.85 * k);
    });
    cam.position.set(mx * 0.18, HEIGHT, my * 0.18); // faint parallax
    cam.lookAt(0, 0, 0);
    renderer.render(scene, cam);
    requestAnimationFrame(frame);
  }
  return {
    setTarget(v) { v = clamp(v); if (v <= 0.001 && T > 0.001) zeroAt = performance.now(); T = v; },
    target: () => T, progress: () => P, atZeroFor: () => (T <= 0.001 ? performance.now() - zeroAt : -1),
    show() { if (visible) return; visible = true; t0 = performance.now() + 1000; if (!looping) { looping = true; requestAnimationFrame(frame); } },
    setActive(v) { active = v; if (v && visible && !looping) { looping = true; requestAnimationFrame(frame); } }, // wait for the sand to fade in
  };
}
