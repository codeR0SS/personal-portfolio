import * as THREE from 'three';
import { TOP, HALF_L, HALF_W, NET_H, TABLE_L, TABLE_W } from './physics.js';
import * as TX from './textures.js';
import sandUrl from './assets/sand.jpg';
import sandNormalUrl from './assets/sand-normal.jpg';

const SEA_Y = -0.03;
const SHORE_Z = -5.2;

function shadowy(obj, cast = true, receive = true) {
  obj.traverse((o) => {
    if (o.isMesh) { o.castShadow = cast; o.receiveShadow = receive; }
  });
  return obj;
}

let blobTex;
export function blob(w, d, opacity) {
  if (!blobTex) {
    blobTex = TX.tex(TX.canvas(64, 64, (x) => {
      const g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
      g.addColorStop(0, 'rgba(60,40,25,1)');
      g.addColorStop(0.5, 'rgba(60,40,25,0.5)');
      g.addColorStop(1, 'rgba(60,40,25,0)');
      x.fillStyle = g;
      x.fillRect(0, 0, 64, 64);
    }));
  }
  const m = new THREE.Mesh(
    new THREE.PlaneGeometry(w, d),
    new THREE.MeshBasicMaterial({ map: blobTex, transparent: true, opacity, depthWrite: false }),
  );
  m.rotation.x = -Math.PI / 2;
  return m;
}

// ───────── sky light for reflections ─────────
function skyEnvironment(renderer) {
  const s = new THREE.Scene();
  const sky = new THREE.Mesh(
    new THREE.SphereGeometry(50, 32, 16),
    new THREE.ShaderMaterial({
      side: THREE.BackSide,
      vertexShader: 'varying vec3 vD; void main(){ vD = normalize(position); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); }',
      fragmentShader: `varying vec3 vD;
        void main(){
          float h = vD.y;
          vec3 top = vec3(0.32,0.58,0.86), hor = vec3(0.86,0.9,0.92), gnd = vec3(0.78,0.7,0.6);
          vec3 c = h > 0.0 ? mix(hor, top, pow(h, 0.6)) : mix(hor, gnd, pow(-h, 0.4));
          vec3 sd = normalize(vec3(-0.45, 0.8, 0.38));
          c += vec3(6.0,5.4,4.6) * pow(max(dot(vD, sd), 0.0), 600.0);
          gl_FragColor = vec4(c, 1.0);
        }`,
    }),
  );
  s.add(sky);
  const pm = new THREE.PMREMGenerator(renderer);
  const env = pm.fromScene(s, 0.02).texture;
  pm.dispose();
  return env;
}

// ───────── sand ─────────
function makeSand(anisotropy) {
  const loader = new THREE.TextureLoader();
  const map = loader.load(sandUrl);
  map.colorSpace = THREE.SRGBColorSpace;
  const nrm = loader.load(sandNormalUrl);
  for (const t of [map, nrm]) {
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(26, 16);
    t.anisotropy = anisotropy;
  }

  const geo = new THREE.PlaneGeometry(44, 26, 110, 70);
  geo.rotateX(-Math.PI / 2);
  geo.translate(0, 0, 1);
  const pos = geo.attributes.position;
  const col = new Float32Array(pos.count * 3);
  const r = TX.rng(31);
  const bumps = Array.from({ length: 26 }, () => [(r() - 0.5) * 30, (r() - 0.5) * 18 + 2, 0.6 + r() * 1.6, (r() - 0.4) * 0.07]);
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const z = pos.getZ(i);
    const play = Math.max(0, Math.min(1, 1.6 - 1.6 * Math.max(Math.abs(x) / 4.2, Math.abs(z - 0.3) / 3.4)));
    let y = 0;
    for (const [bx, bz, br, bh] of bumps) y += bh * Math.exp(-((x - bx) ** 2 + (z - bz) ** 2) / (br * br));
    y *= 1 - play;
    if (z < -3.6) y -= (-3.6 - z) * 0.075; // slope down into the water
    pos.setY(i, y - 0.004);
    // wetness darkens the sand near the water; slow tonal drift breaks up repetition
    const wet = THREE.MathUtils.smoothstep(-z, 3.8, 4.9);
    const drift = 0.94 + 0.06 * Math.sin(x * 0.31 + z * 0.17) * Math.cos(x * 0.13 - z * 0.29);
    const k = drift * (1 - wet * 0.38);
    col[i * 3] = k * (1 - wet * 0.04);
    col[i * 3 + 1] = k * (1 - wet * 0.02);
    col[i * 3 + 2] = k;
  }
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  geo.computeVertexNormals();

  const mat = new THREE.MeshStandardMaterial({
    map, normalMap: nrm, normalScale: new THREE.Vector2(1.1, 1.1),
    color: '#ece3d8', roughness: 1, metalness: 0, vertexColors: true,
  });
  // Blend a second, offset sample of the photo through soft noise so the tile never visibly repeats.
  mat.onBeforeCompile = (sh) => {
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', `#include <common>
        float vh(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7))) * 43758.5453); }
        float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f);
          return mix(mix(vh(i), vh(i+vec2(1,0)), f.x), mix(vh(i+vec2(0,1)), vh(i+vec2(1,1)), f.x), f.y); }`)
      .replace('#include <map_fragment>', `
        #ifdef USE_MAP
          vec2 uvB = mat2(0.8,-0.6,0.6,0.8) * vMapUv * 0.73 + vec2(0.37, 0.11);
          float m = smoothstep(0.3, 0.7, vn(vMapUv * 0.09) * 0.7 + vn(vMapUv * 0.23) * 0.3);
          vec4 sampledDiffuseColor = mix(texture2D(map, vMapUv), texture2D(map, uvB), m);
          diffuseColor *= sampledDiffuseColor;
        #endif`);
  };
  const mesh = new THREE.Mesh(geo, mat);
  mesh.receiveShadow = true;
  return mesh;
}

// ───────── sea ─────────
function makeSea() {
  const mat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: {
      uTime: { value: 0 },
      uDeep: { value: new THREE.Color('#0f5d78') },
      uShallow: { value: new THREE.Color('#4fb8b6') },
      uSky: { value: new THREE.Color('#bcd9e6') },
      uHaze: { value: new THREE.Color('#d6e6ea') },
      uSunDir: { value: new THREE.Vector3(-0.45, 0.8, 0.38).normalize() },
      uShore: { value: SHORE_Z },
    },
    vertexShader: 'varying vec3 vW; void main(){ vec4 w = modelMatrix*vec4(position,1.0); vW = w.xyz; gl_Position = projectionMatrix*viewMatrix*w; }',
    fragmentShader: `varying vec3 vW; uniform float uTime, uShore; uniform vec3 uDeep, uShallow, uSky, uHaze, uSunDir;
      void main(){
        vec2 p = vW.xz;
        float t = uTime;
        vec2 g = vec2(0.0);
        g += vec2(0.31, 0.9) * cos(dot(p, vec2(0.31, 0.9)) * 2.1 + t * 1.3) * 0.09;
        g += vec2(-0.7, 0.6) * cos(dot(p, vec2(-0.7, 0.6)) * 3.7 + t * 1.9) * 0.05;
        g += vec2(0.9, 0.2) * cos(dot(p, vec2(0.9, 0.2)) * 7.3 + t * 2.7) * 0.03;
        g += vec2(-0.2, 1.0) * cos(dot(p, vec2(-0.2, 1.0)) * 13.0 + t * 3.4) * 0.018;
        vec3 n = normalize(vec3(-g.x, 1.0, -g.y));
        vec3 v = normalize(cameraPosition - vW);
        float fres = 0.03 + 0.97 * pow(1.0 - max(dot(n, v), 0.0), 5.0);
        float depth = smoothstep(uShore - 0.2, uShore - 7.0, vW.z);
        vec3 base = mix(uShallow, uDeep, depth);
        vec3 c = mix(base, uSky, clamp(fres * 1.4, 0.0, 1.0));
        c += vec3(1.0, 0.95, 0.85) * pow(max(dot(reflect(-uSunDir, n), v), 0.0), 220.0) * 3.0;
        float d = length(cameraPosition.xz - vW.xz);
        c = mix(c, uHaze, smoothstep(12.0, 45.0, d));
        float a = mix(0.35, 0.97, smoothstep(uShore, uShore - 1.6, vW.z));
        gl_FragColor = vec4(c, a);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  const sea = new THREE.Mesh(new THREE.PlaneGeometry(120, 60, 1, 1), mat);
  sea.rotation.x = -Math.PI / 2;
  sea.position.set(0, SEA_Y, SHORE_Z - 29.6);
  sea.renderOrder = 1;
  return sea;
}

// ───────── table ─────────
function makeTable() {
  const g = new THREE.Group();
  const topTex = TX.tex(TX.tableTop(512, 920, 0.02 / TABLE_W));
  const paint = new THREE.MeshPhysicalMaterial({ color: '#1a4770', roughness: 0.55, clearcoat: 0.3, clearcoatRoughness: 0.4 });
  const topMat = new THREE.MeshPhysicalMaterial({ map: topTex, roughness: 0.48, clearcoat: 0.35, clearcoatRoughness: 0.35 });
  const top = new THREE.Mesh(new THREE.BoxGeometry(TABLE_W, 0.025, TABLE_L), [paint, paint, topMat, paint, paint, paint]);
  top.position.y = TOP - 0.0125;
  g.add(top);

  const steel = new THREE.MeshStandardMaterial({ color: '#3a3f45', metalness: 0.75, roughness: 0.38 });
  const rubber = new THREE.MeshStandardMaterial({ color: '#151515', roughness: 0.8 });
  const bar = (w, h, d, x, y, z) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), steel);
    m.position.set(x, y, z);
    g.add(m);
    return m;
  };
  // apron frame under the top
  const ay = TOP - 0.045;
  bar(0.03, 0.04, TABLE_L - 0.1, -HALF_W + 0.06, ay, 0);
  bar(0.03, 0.04, TABLE_L - 0.1, HALF_W - 0.06, ay, 0);
  for (const z of [-HALF_L + 0.06, -0.06, 0.06, HALF_L - 0.06]) bar(TABLE_W - 0.12, 0.04, 0.03, 0, ay, z);

  // two leg frames per half, with casters
  const legH = TOP - 0.065 - 0.075;
  for (const sz of [-1, 1]) {
    const z = sz * (HALF_L - 0.32);
    for (const sx of [-1, 1]) {
      const x = sx * (HALF_W - 0.16);
      bar(0.04, legH, 0.04, x, 0.075 + legH / 2, z);
      const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.03, 18), rubber);
      wheel.rotation.z = Math.PI / 2;
      wheel.position.set(x, 0.04, z);
      g.add(wheel);
      const fork = bar(0.05, 0.03, 0.05, x, 0.085, z);
      fork.material = steel;
      // diagonal brace toward the centre
      const br = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.011, 0.62, 8), steel);
      br.position.set(x, TOP - 0.25, z - sz * 0.22);
      br.rotation.x = sz * 0.75;
      g.add(br);
    }
    bar(TABLE_W - 0.32, 0.03, 0.03, 0, 0.22, z);
  }

  // net, posts and clamps
  const netTex = TX.tex(TX.netCanvas());
  const net = new THREE.Mesh(
    new THREE.PlaneGeometry(TABLE_W + 0.2, NET_H),
    new THREE.MeshStandardMaterial({ map: netTex, transparent: true, alphaTest: 0.25, side: THREE.DoubleSide, roughness: 0.9 }),
  );
  net.position.set(0, TOP + NET_H / 2, 0);
  g.add(net);
  const postMat = new THREE.MeshStandardMaterial({ color: '#222', metalness: 0.6, roughness: 0.4 });
  for (const sx of [-1, 1]) {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.011, NET_H + 0.02, 10), postMat);
    post.position.set(sx * (HALF_W + 0.1), TOP + NET_H / 2, 0);
    g.add(post);
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.016, 0.03), postMat);
    arm.position.set(sx * (HALF_W + 0.045), TOP + 0.01, 0);
    g.add(arm);
    const clamp = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.06, 0.04), postMat);
    clamp.position.set(sx * (HALF_W + 0.005), TOP - 0.03, 0);
    g.add(clamp);
  }
  shadowy(g);
  net.castShadow = false;
  return g;
}

// ───────── paddle ─────────
let paddleShared;
function paddleParts() {
  if (paddleShared) return paddleShared;
  const blade = new THREE.Shape();
  blade.absellipse(0, 0, 0.076, 0.079, 0, Math.PI * 2, false, 0);
  const bladeGeo = new THREE.ExtrudeGeometry(blade, { depth: 0.0058, bevelEnabled: true, bevelThickness: 0.0006, bevelSize: 0.0006, bevelSegments: 2, curveSegments: 48 });
  bladeGeo.translate(0, 0, -0.0029);
  const rubberGeo = new THREE.ShapeGeometry(blade, 48);

  const h = new THREE.Shape();
  h.moveTo(-0.0125, -0.05);
  h.bezierCurveTo(-0.014, -0.09, -0.0135, -0.12, -0.0165, -0.152);
  h.quadraticCurveTo(-0.017, -0.162, -0.008, -0.163);
  h.lineTo(0.008, -0.163);
  h.quadraticCurveTo(0.017, -0.162, 0.0165, -0.152);
  h.bezierCurveTo(0.0135, -0.12, 0.014, -0.09, 0.0125, -0.05);
  h.quadraticCurveTo(0.0, -0.042, -0.0125, -0.05);
  const handleGeo = new THREE.ExtrudeGeometry(h, { depth: 0.017, bevelEnabled: true, bevelThickness: 0.0035, bevelSize: 0.0035, bevelSegments: 4, curveSegments: 16 });
  handleGeo.translate(0, 0, -0.0085);

  const woodTex = TX.tex(TX.woodCanvas(256, 64, '#d8b27c', '#8a6036', 5, 26), { repeat: [14, 14] });
  const ply = TX.tex(TX.canvas(64, 64, (x) => {
    for (let i = 0; i < 8; i++) { x.fillStyle = i % 2 ? '#c9a06a' : '#8a5f34'; x.fillRect(0, i * 8, 64, 8); }
  }), { repeat: [1, 1] });
  paddleShared = {
    bladeGeo, rubberGeo, handleGeo,
    handleMat: new THREE.MeshStandardMaterial({ map: woodTex, roughness: 0.55 }),
    edgeMat: new THREE.MeshStandardMaterial({ map: ply, color: '#e8d2b0', roughness: 0.7 }),
  };
  return paddleShared;
}

export function makePaddle(frontColor, backColor) {
  const P = paddleParts();
  const group = new THREE.Group();
  const head = new THREE.Group();
  group.add(head);
  head.add(new THREE.Mesh(P.bladeGeo, P.edgeMat));
  const rubberMat = (c) => new THREE.MeshPhysicalMaterial({ color: c, roughness: 0.42, clearcoat: 0.25, clearcoatRoughness: 0.6, emissive: c, emissiveIntensity: 0, side: THREE.DoubleSide });
  const front = rubberMat(frontColor);
  const back = rubberMat(backColor);
  const f = new THREE.Mesh(P.rubberGeo, front);
  f.position.z = -0.0041;
  f.rotation.y = Math.PI;
  const b = new THREE.Mesh(P.rubberGeo, back);
  b.position.z = 0.0041;
  head.add(f, b);
  head.add(new THREE.Mesh(P.handleGeo, P.handleMat));
  shadowy(group, true, false);
  return {
    group,
    head,
    setFlash(v) { front.emissiveIntensity = v * 0.5; back.emissiveIntensity = v * 0.5; },
  };
}

// ───────── palm ─────────
function makePalm(seed, height, lean, fronds = 16) {
  const r = TX.rng(seed);
  const g = new THREE.Group();
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(lean.x * 0.15, height * 0.33, lean.z * 0.15),
    new THREE.Vector3(lean.x * 0.55, height * 0.68, lean.z * 0.55),
    new THREE.Vector3(lean.x, height, lean.z),
  ]);

  // trunk built ring by ring so it can taper and flare at the base
  const segs = 40;
  const sides = 14;
  const verts = [];
  const uvs = [];
  const idx = [];
  for (let i = 0; i <= segs; i++) {
    const t = i / segs;
    const c = curve.getPoint(t);
    const rad = 0.13 + (1 - t) * 0.06 + Math.exp(-t * 18) * 0.12 + Math.sin(t * 90) * 0.004;
    for (let j = 0; j <= sides; j++) {
      const a = (j / sides) * Math.PI * 2;
      verts.push(c.x + Math.cos(a) * rad, c.y, c.z + Math.sin(a) * rad);
      uvs.push(j / sides, t * height * 0.55);
    }
  }
  for (let i = 0; i < segs; i++) {
    for (let j = 0; j < sides; j++) {
      const a = i * (sides + 1) + j;
      const b = a + sides + 1;
      idx.push(a, b, a + 1, b, b + 1, a + 1);
    }
  }
  const tg = new THREE.BufferGeometry();
  tg.setAttribute('position', new THREE.Float32BufferAttribute(verts, 3));
  tg.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  tg.setIndex(idx);
  tg.computeVertexNormals();
  const barkC = TX.barkCanvas(seed);
  const barkMap = TX.tex(barkC, { repeat: [2, 1] });
  const barkNrm = TX.tex(TX.normalFrom(barkC, 3), { srgb: false, repeat: [2, 1] });
  g.add(new THREE.Mesh(tg, new THREE.MeshStandardMaterial({ map: barkMap, normalMap: barkNrm, roughness: 0.95 })));

  // crown
  const crown = new THREE.Group();
  crown.position.copy(curve.getPoint(1));
  g.add(crown);
  const fc = TX.frondCanvas(seed + 1);
  const fmap = TX.tex(fc);
  const fmat = new THREE.MeshStandardMaterial({ map: fmap, alphaTest: 0.45, side: THREE.DoubleSide, roughness: 0.75 });
  const depth = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: fmap, alphaTest: 0.45, side: THREE.DoubleSide });
  for (let i = 0; i < fronds; i++) {
    const L = 2.3 + r() * 0.9;
    const W = 1.05;
    const nx = 4;
    const nz = 18;
    const fv = [];
    const fu = [];
    const fi = [];
    const droop = 0.35 + r() * 0.35;
    for (let j = 0; j <= nz; j++) {
      const s = j / nz;
      for (let k = 0; k <= nx; k++) {
        const u = k / nx;
        const x = (u - 0.5) * W;
        const y = s * L * 0.35 - s * s * L * droop + Math.abs(x) * 0.28 * s;
        fv.push(x, y, s * L);
        fu.push(u, 1 - s);
      }
    }
    for (let j = 0; j < nz; j++) {
      for (let k = 0; k < nx; k++) {
        const a = j * (nx + 1) + k;
        const b = a + nx + 1;
        fi.push(a, b, a + 1, b, b + 1, a + 1);
      }
    }
    const fg = new THREE.BufferGeometry();
    fg.setAttribute('position', new THREE.Float32BufferAttribute(fv, 3));
    fg.setAttribute('uv', new THREE.Float32BufferAttribute(fu, 2));
    fg.setIndex(fi);
    fg.computeVertexNormals();
    const m = new THREE.Mesh(fg, fmat);
    m.customDepthMaterial = depth;
    m.rotation.order = 'YXZ';
    m.rotation.y = (i / fronds) * Math.PI * 2 + r() * 0.35;
    m.rotation.x = -0.15 - r() * 0.45 + (i % 3 === 0 ? 0.25 : 0);
    m.rotation.z = (r() - 0.5) * 0.4;
    crown.add(m);
  }
  const coco = new THREE.MeshStandardMaterial({ color: '#5d6b2c', roughness: 0.6 });
  for (let i = 0; i < 6; i++) {
    const c = new THREE.Mesh(new THREE.SphereGeometry(0.085, 14, 10), coco);
    c.scale.set(1, 1.15, 1);
    c.position.set(Math.cos(i * 1.1) * 0.14, -0.16 - (i % 2) * 0.06, Math.sin(i * 1.1) * 0.14);
    crown.add(c);
  }
  shadowy(g, true, true);
  g.userData.crown = crown;
  return g;
}

// ───────── driftwood scoreboard ─────────
function makeBoard() {
  const g = new THREE.Group();
  const W = 768;
  const H = 460;
  const height = TX.driftwood(W, H);
  const base = TX.canvas(W, H, (x) => {
    x.fillStyle = '#b8a991';
    x.fillRect(0, 0, W, H);
    x.globalCompositeOperation = 'multiply';
    x.globalAlpha = 0.65;
    x.drawImage(height, 0, 0);
    x.globalCompositeOperation = 'source-over';
    x.globalAlpha = 1;
  });
  const c = TX.canvas(W, H, () => {});
  const ctx = c.getContext('2d');
  const t = TX.tex(c);
  const nrm = TX.tex(TX.normalFrom(height, 2.5, false), { srgb: false });
  const wood = new THREE.MeshStandardMaterial({ color: '#9b8a72', roughness: 0.95 });
  const front = new THREE.MeshStandardMaterial({ map: t, normalMap: nrm, roughness: 0.92 });
  const board = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.9, 0.05), [wood, wood, wood, wood, front, wood]);
  board.position.y = 1.15;
  board.rotation.z = 0.015;
  g.add(board);
  const barkC = TX.barkCanvas(41);
  const postMat = new THREE.MeshStandardMaterial({ map: TX.tex(barkC), color: '#b0a48f', roughness: 0.95 });
  for (const sx of [-0.6, 0.6]) {
    const p = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.065, 1.75, 10), postMat);
    p.position.set(sx, 0.85, -0.06);
    p.rotation.z = sx * 0.02;
    g.add(p);
    const rope = new THREE.Mesh(new THREE.TorusGeometry(0.062, 0.009, 6, 18), new THREE.MeshStandardMaterial({ color: '#c9b48a', roughness: 1 }));
    rope.rotation.x = Math.PI / 2;
    rope.position.set(sx, 1.42, -0.06);
    g.add(rope);
  }
  const flagC = TX.canvas(128, 80, (x) => {
    x.fillStyle = '#d9472b'; x.fillRect(0, 0, 128, 80);
    x.fillStyle = '#f3ead8'; x.fillRect(0, 30, 128, 20);
  });
  const flagGeo = new THREE.PlaneGeometry(0.34, 0.2, 8, 2);
  flagGeo.translate(0.17, 0, 0);
  const flag = new THREE.Mesh(flagGeo, new THREE.MeshStandardMaterial({ map: TX.tex(flagC), side: THREE.DoubleSide, roughness: 0.9 }));
  flag.position.set(0.6, 1.62, -0.06);
  g.add(flag);
  shadowy(g);
  return { group: g, tex: { c, ctx, t, base }, flagGeo, flagBase: flagGeo.attributes.position.array.slice() };
}

export function drawBoard(tex, d) {
  const { ctx: x, c, base } = tex;
  const W = c.width;
  const H = c.height;
  x.globalCompositeOperation = 'source-over';
  x.globalAlpha = 1;
  x.drawImage(base, 0, 0);
  x.textAlign = 'center';
  x.globalAlpha = 0.88;
  x.fillStyle = '#23464e';
  x.font = '500 40px "DM Mono", ui-monospace, monospace';
  x.fillText('SHACK TABLE', W / 2, 78);
  x.font = 'italic 400 170px "Fraunces", Georgia, serif';
  x.fillStyle = '#9a2d1c';
  x.fillText(String(d.you), W * 0.29, 270);
  x.fillStyle = '#23464e';
  x.fillText(String(d.ai), W * 0.71, 270);
  x.fillStyle = '#4a3523';
  x.font = 'italic 400 110px "Fraunces", Georgia, serif';
  x.fillText(':', W / 2, 250);
  x.font = '500 34px "DM Mono", ui-monospace, monospace';
  x.fillStyle = '#9a2d1c';
  x.fillText(d.youLabel.toUpperCase(), W * 0.29, 325);
  x.fillStyle = '#23464e';
  x.fillText(d.aiLabel.toUpperCase(), W * 0.71, 325);
  x.fillStyle = '#3b2a1a';
  x.fillText(`${d.time}   ·   RALLY ${d.rally}`, W / 2, 405);
  // weathered paint: knock specks out of the lettering
  x.globalAlpha = 0.35;
  x.globalCompositeOperation = 'destination-out';
  const r = TX.rng(77);
  for (let i = 0; i < 900; i++) x.fillRect(r() * W, r() * H, 1 + r() * 3, 1 + r() * 2);
  x.globalCompositeOperation = 'destination-over';
  x.globalAlpha = 1;
  x.drawImage(base, 0, 0);
  x.globalCompositeOperation = 'source-over';
  tex.t.needsUpdate = true;
}

// ───────── props ─────────
function makeProps(scene) {
  // towel, gently crumpled
  const towelC = TX.towelCanvas();
  const tg = new THREE.PlaneGeometry(0.78, 1.55, 30, 60);
  tg.rotateX(-Math.PI / 2);
  const tp = tg.attributes.position;
  for (let i = 0; i < tp.count; i++) {
    const x = tp.getX(i);
    const z = tp.getZ(i);
    tp.setY(i, 0.03 + 0.01 * Math.sin(x * 9 + z * 3) * Math.cos(z * 7) + (z > 0.6 ? (z - 0.6) * 0.12 * Math.sin(x * 14) : 0));
  }
  tg.computeVertexNormals();
  const towel = new THREE.Mesh(tg, new THREE.MeshStandardMaterial({
    map: TX.tex(towelC), normalMap: TX.tex(TX.normalFrom(towelC, 1.4), { srgb: false }), roughness: 1, side: THREE.DoubleSide,
  }));
  towel.rotation.y = 0.32;
  towel.position.set(-2.35, 0, 0.35);
  towel.receiveShadow = true;
  scene.add(towel);

  // flip-flops
  const sole = new THREE.Shape();
  sole.moveTo(0, -0.13);
  sole.bezierCurveTo(0.045, -0.13, 0.042, -0.05, 0.038, 0.0);
  sole.bezierCurveTo(0.036, 0.06, 0.058, 0.08, 0.05, 0.11);
  sole.bezierCurveTo(0.04, 0.145, -0.04, 0.145, -0.05, 0.11);
  sole.bezierCurveTo(-0.058, 0.08, -0.036, 0.06, -0.038, 0.0);
  sole.bezierCurveTo(-0.042, -0.05, -0.045, -0.13, 0, -0.13);
  const sg = new THREE.ExtrudeGeometry(sole, { depth: 0.016, bevelEnabled: true, bevelThickness: 0.003, bevelSize: 0.003, bevelSegments: 2, curveSegments: 20 });
  sg.rotateX(-Math.PI / 2);
  const soleMat = new THREE.MeshStandardMaterial({ color: '#2f6f8f', roughness: 0.85 });
  const strapMat = new THREE.MeshStandardMaterial({ color: '#f0e6d6', roughness: 0.6 });
  const flop = (x, z, rot) => {
    const f = new THREE.Group();
    f.add(new THREE.Mesh(sg, soleMat));
    const strap = new THREE.TubeGeometry(new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.04, 0.02, 0.0), new THREE.Vector3(-0.02, 0.05, -0.06), new THREE.Vector3(0, 0.025, -0.085),
      new THREE.Vector3(0.02, 0.05, -0.06), new THREE.Vector3(0.04, 0.02, 0.0),
    ]), 30, 0.006, 6);
    f.add(new THREE.Mesh(strap, strapMat));
    f.position.set(x, 0.004, z);
    f.rotation.y = rot;
    shadowy(f);
    scene.add(f);
  };
  flop(-1.62, 1.08, 0.35);
  flop(-1.46, 1.16, 0.12);

  // coconuts on the sand
  const fib = TX.fibreCanvas();
  const cocoMat = new THREE.MeshStandardMaterial({ map: TX.tex(fib), normalMap: TX.tex(TX.normalFrom(fib, 4), { srgb: false }), roughness: 0.95 });
  [[1.72, 0.95, 0.12], [1.95, 1.1, 0.11], [0.95, 2.85, 0.12]].forEach(([x, z, s], i) => {
    const geo = new THREE.SphereGeometry(s, 28, 20);
    const p = geo.attributes.position;
    for (let k = 0; k < p.count; k++) {
      const v = new THREE.Vector3().fromBufferAttribute(p, k);
      const n = 1 + 0.05 * Math.sin(v.x * 60 + i) * Math.sin(v.y * 50) + (v.z > 0 ? v.z * 0.6 : 0);
      p.setXYZ(k, v.x * n, v.y * n * 0.88, v.z * n);
    }
    geo.computeVertexNormals();
    const m = new THREE.Mesh(geo, cocoMat);
    m.position.set(x, s * 0.82, z);
    m.rotation.set(0.3 * i, i * 1.7, 0.2);
    shadowy(m);
    scene.add(m);
  });

  // a couple of spare balls in the sand
  const bm = new THREE.MeshStandardMaterial({ color: '#ff8a2a', roughness: 0.5 });
  [[-1.95, 0.95], [1.55, 1.7], [-0.7, 2.6]].forEach(([x, z]) => {
    const b = new THREE.Mesh(new THREE.SphereGeometry(0.02, 16, 12), bm);
    b.position.set(x, 0.016, z);
    shadowy(b);
    scene.add(b);
  });
}

// ───────── whole scene ─────────
export function buildScene(scene, renderer, { shadowSize = 2048 } = {}) {
  scene.background = new THREE.Color('#cfe3ea');
  scene.fog = new THREE.Fog('#d6e6ea', 14, 48);
  scene.environment = skyEnvironment(renderer);
  scene.environmentIntensity = 0.75;

  scene.add(new THREE.HemisphereLight('#d7ecf7', '#e6d3b6', 0.55));
  const sun = new THREE.DirectionalLight('#fff0da', 3.1);
  sun.position.set(-4.5, 8, 3.8);
  sun.target.position.set(0, 0, -0.6);
  sun.castShadow = true;
  sun.shadow.mapSize.set(shadowSize, shadowSize);
  const sc = sun.shadow.camera;
  sc.left = -7; sc.right = 7; sc.top = 7; sc.bottom = -7; sc.near = 1; sc.far = 30;
  sun.shadow.bias = -0.0004;
  sun.shadow.normalBias = 0.025;
  scene.add(sun, sun.target);

  scene.add(makeSand(renderer.capabilities.getMaxAnisotropy()));
  const sea = makeSea();
  scene.add(sea);

  const foamTex = TX.tex(TX.foamCanvas(), { repeat: [10, 1] });
  const foams = [0, 1].map((i) => {
    const f = new THREE.Mesh(new THREE.PlaneGeometry(120, 0.8), new THREE.MeshBasicMaterial({ map: foamTex, transparent: true, depthWrite: false, opacity: 0.9 }));
    f.rotation.x = -Math.PI / 2;
    f.position.set(i * 3, SEA_Y + 0.01, SHORE_Z - i * 0.7);
    f.renderOrder = 2;
    scene.add(f);
    return f;
  });

  scene.add(makeTable());

  const palms = [
    makePalm(5, 5.2, { x: 1.0, z: 0.3 }),
    makePalm(8, 6.0, { x: 0.6, z: -0.4 }),
    makePalm(12, 5.4, { x: -0.9, z: 0.2 }),
  ];
  palms[0].position.set(-3.4, 0, -1.3);
  palms[1].position.set(-4.8, 0, -3.8);
  palms[2].position.set(4.4, 0, -3.6);
  palms.forEach((p) => scene.add(p));

  const board = makeBoard();
  board.group.position.set(2.45, 0, -1.6);
  board.group.rotation.y = -0.42;
  scene.add(board.group);

  makeProps(scene);

  function update(t, dt, wind) {
    sea.material.uniforms.uTime.value = t;
    foams.forEach((f, i) => {
      const ph = t * 0.5 + i * 2.1;
      f.position.z = SHORE_Z - i * 0.7 + Math.sin(ph) * 0.45;
      f.material.opacity = 0.55 + 0.4 * Math.sin(ph + 1.2);
      foamTex.offset.x = t * 0.004;
    });
    palms.forEach((p, i) => {
      const cr = p.userData.crown;
      cr.rotation.z = Math.sin(t * 0.8 + i) * 0.025 + wind * 0.07;
      cr.rotation.x = Math.cos(t * 0.6 + i * 2) * 0.02;
    });
    const a = board.flagGeo.attributes.position;
    const dir = wind >= 0 ? 1 : -1;
    const strength = 0.45 + Math.min(Math.abs(wind) / 0.3, 1) * 0.55;
    for (let i = 0; i < a.count; i++) {
      const bx = board.flagBase[i * 3];
      a.setX(i, bx * dir * strength);
      a.setZ(i, Math.sin(t * 7 - bx * 14) * 0.03 * (bx / 0.34));
      a.setY(i, board.flagBase[i * 3 + 1] - (1 - strength) * bx * 0.6);
    }
    a.needsUpdate = true;
  }

  return { update, board };
}
