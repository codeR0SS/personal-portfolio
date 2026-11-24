import * as THREE from 'three';

// ───────── time-of-day keyframes (p = scroll progress 0..1) ─────────
const KEYS = [
  { p: 0.0,  top: '#41518f', bot: '#ffb07c', sun: '#ffcf9a', sunI: 1.0, hemi: 0.55, lum: 0.75, deep: '#24557f', shallow: '#6fb7b0' },
  { p: 0.14, top: '#5aa4e2', bot: '#d6ecf5', sun: '#fff1d6', sunI: 1.6, hemi: 0.9,  lum: 1.0,  deep: '#1f6fa3', shallow: '#62d0c2' },
  { p: 0.38, top: '#2c8ddb', bot: '#bfe6f2', sun: '#ffffff', sunI: 2.0, hemi: 1.0,  lum: 1.0,  deep: '#0f6aa5', shallow: '#4fd6c4' },
  { p: 0.58, top: '#6b9ccf', bot: '#ffc47e', sun: '#ffd9a0', sunI: 1.6, hemi: 0.8,  lum: 0.9,  deep: '#1b5f8f', shallow: '#59c3b4' },
  { p: 0.72, top: '#3b2d66', bot: '#ff7660', sun: '#ff9a6a', sunI: 1.0, hemi: 0.5,  lum: 0.65, deep: '#243b66', shallow: '#5a8fa6' },
  { p: 0.86, top: '#10183c', bot: '#4b3a7c', sun: '#6a6fb8', sunI: 0.35, hemi: 0.3, lum: 0.3,  deep: '#0c1c3e', shallow: '#26456a' },
  { p: 1.0,  top: '#050816', bot: '#13204a', sun: '#8fa4ff', sunI: 0.4, hemi: 0.28, lum: 0.18, deep: '#060f26', shallow: '#12294d' },
].map((k) => ({
  ...k,
  top: new THREE.Color(k.top), bot: new THREE.Color(k.bot), sun: new THREE.Color(k.sun),
  deep: new THREE.Color(k.deep), shallow: new THREE.Color(k.shallow),
}));

const tmpA = new THREE.Color();
function sample(p) {
  let i = 0;
  while (i < KEYS.length - 2 && p > KEYS[i + 1].p) i++;
  const a = KEYS[i], b = KEYS[i + 1];
  const t = THREE.MathUtils.smoothstep(p, a.p, b.p);
  const L = THREE.MathUtils.lerp;
  return {
    top: a.top.clone().lerp(b.top, t), bot: a.bot.clone().lerp(b.bot, t), sun: a.sun.clone().lerp(b.sun, t),
    deep: a.deep.clone().lerp(b.deep, t), shallow: a.shallow.clone().lerp(b.shallow, t),
    sunI: L(a.sunI, b.sunI, t), hemi: L(a.hemi, b.hemi, t), lum: L(a.lum, b.lum, t),
  };
}

const PATH_LEN = 236;
const BONFIRE_Z = -252;
const SEA_Y = -0.25;
const ss = THREE.MathUtils.smoothstep;

export function sandHeight(x, z) {
  let y = 0.35 - ss(x, -2, 10) * 1.0;
  y += 0.1 * Math.sin(x * 0.6 + z * 0.13) * (1 - ss(x, -2, 4));
  if (x < -8) y += (-8 - x) * 0.05;
  return y;
}

function rand(seed) { // deterministic
  let s = seed;
  return () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;
}

// ───────── builders ─────────
function makePalm(r) {
  const g = new THREE.Group();
  const h = 6 + r() * 3.5;
  const lean = (0.8 + r() * 1.6);
  const tg = new THREE.CylinderGeometry(0.17, 0.3, h, 6, 5, true);
  const pos = tg.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const t = (pos.getY(i) + h / 2) / h;
    pos.setX(i, pos.getX(i) + t * t * lean);
  }
  tg.translate(0, h / 2, 0);
  tg.computeVertexNormals();
  g.add(new THREE.Mesh(tg, new THREE.MeshStandardMaterial({ color: '#7a5a3a', flatShading: true, roughness: 1 })));
  const top = new THREE.Group();
  top.position.set(lean, h, 0);
  const n = 9;
  const greens = ['#2f7d4a', '#3a8f52', '#27693f'];
  for (let i = 0; i < n; i++) {
    const L = 3.0 + r() * 1.2;
    const fg = new THREE.PlaneGeometry(0.95, L, 1, 5);
    fg.translate(0, L / 2, 0);
    const p = fg.attributes.position;
    for (let k = 0; k < p.count; k++) {
      const y = p.getY(k);
      p.setZ(k, p.getZ(k) - Math.pow(y / L, 2) * 1.5);
      p.setX(k, p.getX(k) * (1 - 0.7 * Math.pow(y / L, 2)));
    }
    fg.rotateX(-Math.PI / 2);
    fg.computeVertexNormals();
    const m = new THREE.Mesh(fg, new THREE.MeshStandardMaterial({
      color: greens[i % 3], flatShading: true, side: THREE.DoubleSide, roughness: 0.9 }));
    m.rotation.x = 0.28 + r() * 0.15;
    const pivot = new THREE.Group();
    pivot.rotation.y = (i / n) * Math.PI * 2 + r() * 0.3;
    pivot.add(m);
    top.add(pivot);
  }
  const co = new THREE.MeshStandardMaterial({ color: '#4d3a22', flatShading: true });
  for (let i = 0; i < 3; i++) {
    const c = new THREE.Mesh(new THREE.IcosahedronGeometry(0.22, 0), co);
    c.position.set(Math.cos(i * 2.1) * 0.25, -0.2, Math.sin(i * 2.1) * 0.25);
    top.add(c);
  }
  g.add(top);
  g.userData.sway = top;
  g.rotation.y = r() * Math.PI * 2;
  return g;
}

function makeShack(r, color) {
  const g = new THREE.Group();
  const wall = new THREE.Mesh(new THREE.BoxGeometry(4.2, 2.3, 3.4),
    new THREE.MeshStandardMaterial({ color, flatShading: true, roughness: 0.9 }));
  wall.position.y = 1.15;
  g.add(wall);
  const roof = new THREE.Mesh(new THREE.ConeGeometry(3.7, 1.8, 4),
    new THREE.MeshStandardMaterial({ color: '#b98d4f', flatShading: true }));
  roof.rotation.y = Math.PI / 4; roof.position.y = 3.2; roof.scale.set(1.1, 1, 0.95);
  g.add(roof);
  const door = new THREE.Mesh(new THREE.BoxGeometry(1.1, 1.7, 0.08),
    new THREE.MeshStandardMaterial({ color: '#f4e6c8', emissive: '#ffb347', emissiveIntensity: 0, flatShading: true }));
  door.position.set(1.0, 0.95, 1.72);
  g.add(door);
  g.userData.door = door;
  const sign = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.45, 0.08),
    new THREE.MeshStandardMaterial({ color: '#fff2d6', flatShading: true }));
  sign.position.set(-0.8, 2.0, 1.72);
  g.add(sign);
  return g;
}

function makeUmbrella(color) {
  const g = new THREE.Group();
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 2.3, 5), new THREE.MeshStandardMaterial({ color: '#e8e0d0' }));
  pole.position.y = 1.15; g.add(pole);
  const top = new THREE.Mesh(new THREE.ConeGeometry(1.35, 0.55, 8), new THREE.MeshStandardMaterial({ color, flatShading: true, side: THREE.DoubleSide }));
  top.position.y = 2.4; g.add(top);
  g.rotation.z = (Math.random() - 0.5) * 0.25;
  return g;
}

function makeBoat(color) {
  const g = new THREE.Group();
  const hull = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.6, 4.2), new THREE.MeshStandardMaterial({ color, flatShading: true }));
  hull.position.y = 0.2; g.add(hull);
  const bow = new THREE.Mesh(new THREE.ConeGeometry(0.85, 1.4, 4), new THREE.MeshStandardMaterial({ color, flatShading: true }));
  bow.rotation.x = -Math.PI / 2; bow.rotation.z = Math.PI / 4; bow.position.set(0, 0.2, -2.7); g.add(bow);
  const stripe = new THREE.Mesh(new THREE.BoxGeometry(1.25, 0.12, 4.3), new THREE.MeshStandardMaterial({ color: '#fff', flatShading: true }));
  stripe.position.y = 0.45; g.add(stripe);
  return g;
}

function makeFigure() {
  const g = new THREE.Group();
  const skin = new THREE.MeshStandardMaterial({ color: '#c68b5e', flatShading: true });
  const shirt = new THREE.MeshStandardMaterial({ color: '#e4572e', flatShading: true });
  const shorts = new THREE.MeshStandardMaterial({ color: '#1f3a5f', flatShading: true });
  const hair = new THREE.MeshStandardMaterial({ color: '#1b1410', flatShading: true });
  const body = new THREE.Group(); g.add(body);
  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.7, 0.3), shirt); torso.position.y = 1.3; body.add(torso);
  const head = new THREE.Mesh(new THREE.IcosahedronGeometry(0.2, 1), skin); head.position.y = 1.86; body.add(head);
  const cap = new THREE.Mesh(new THREE.SphereGeometry(0.215, 8, 6, 0, Math.PI * 2, 0, Math.PI * 0.55), hair);
  cap.position.set(0, 1.9, -0.01); body.add(cap);
  const limb = (w, h, mat, x, y) => {
    const p = new THREE.Group(); p.position.set(x, y, 0);
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, w), mat); m.position.y = -h / 2; p.add(m); body.add(p); return p;
  };
  const legL = limb(0.2, 0.95, shorts, -0.14, 0.97), legR = limb(0.2, 0.95, shorts, 0.14, 0.97);
  const armL = limb(0.15, 0.62, skin, -0.37, 1.58), armR = limb(0.15, 0.62, skin, 0.37, 1.58);
  g.userData = { legL, legR, armL, armR, body };
  return g;
}

function makeCloud(r) {
  const g = new THREE.Group();
  const mat = new THREE.MeshBasicMaterial({ color: '#ffffff', fog: false });
  const n = 4 + Math.floor(r() * 3);
  for (let i = 0; i < n; i++) {
    const m = new THREE.Mesh(new THREE.IcosahedronGeometry(4 + r() * 4, 1), mat);
    m.position.set(i * 5 - n * 2.5 + r() * 2, r() * 2, r() * 4);
    m.scale.set(1.3, 0.55, 0.9);
    g.add(m);
  }
  g.userData.mat = mat;
  return g;
}

function foamTexture() {
  const c = document.createElement('canvas'); c.width = 128; c.height = 8;
  const x = c.getContext('2d');
  const gr = x.createLinearGradient(0, 0, 128, 0);
  gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(0.7, 'rgba(255,255,255,0.9)'); gr.addColorStop(0.85, 'rgba(255,255,255,0.35)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
  x.fillStyle = gr; x.fillRect(0, 0, 128, 8);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

// ───────── main scene ─────────
export function createScene(canvas) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.setSize(window.innerWidth, window.innerHeight, false);

  const scene = new THREE.Scene();
  scene.fog = new THREE.Fog('#ffffff', 70, 360);
  const camera = new THREE.PerspectiveCamera(62, window.innerWidth / window.innerHeight, 0.1, 1200);

  const hemi = new THREE.HemisphereLight('#ffffff', '#c9a974', 0.8);
  scene.add(hemi);
  const sunLight = new THREE.DirectionalLight('#ffffff', 1.5);
  scene.add(sunLight, sunLight.target);

  // sky
  const skyMat = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: { uTop: { value: new THREE.Color() }, uBot: { value: new THREE.Color() }, uSunDir: { value: new THREE.Vector3(1, 0, 0) }, uGlow: { value: new THREE.Color() }, uGlowI: { value: 0.5 } },
    vertexShader: `varying vec3 vDir; void main(){ vDir = normalize(position); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0);}`,
    fragmentShader: `varying vec3 vDir; uniform vec3 uTop,uBot,uGlow,uSunDir; uniform float uGlowI;
      void main(){ float h = clamp(vDir.y,0.0,1.0);
        vec3 c = mix(uBot,uTop,pow(smoothstep(0.0,0.75,h),0.8));
        float s = max(dot(normalize(vDir),normalize(uSunDir)),0.0);
        c += uGlow*(pow(s,6.0)*0.35+pow(s,40.0)*0.6)*uGlowI;
        gl_FragColor = vec4(c,1.0);
        #include <colorspace_fragment>
      }`,
  });
  const sky = new THREE.Mesh(new THREE.SphereGeometry(600, 24, 16), skyMat);
  sky.renderOrder = -10;
  scene.add(sky);

  const sunMesh = new THREE.Mesh(new THREE.CircleGeometry(15, 32), new THREE.MeshBasicMaterial({ color: '#fff3d0', fog: false }));
  const moonMesh = new THREE.Mesh(new THREE.CircleGeometry(9, 32), new THREE.MeshBasicMaterial({ color: '#e8eeff', fog: false, transparent: true }));
  scene.add(sunMesh, moonMesh);

  // stars
  const sPos = new Float32Array(1000 * 3);
  const sr = rand(7);
  for (let i = 0; i < 1000; i++) {
    const a = sr() * Math.PI * 2, y = 0.05 + sr() * 0.95, rr = Math.sqrt(1 - y * y);
    sPos.set([Math.cos(a) * rr * 520, y * 520, Math.sin(a) * rr * 520], i * 3);
  }
  const starGeo = new THREE.BufferGeometry(); starGeo.setAttribute('position', new THREE.BufferAttribute(sPos, 3));
  const stars = new THREE.Points(starGeo, new THREE.PointsMaterial({ color: '#ffffff', size: 1.7, sizeAttenuation: false, transparent: true, opacity: 0, fog: false, depthWrite: false }));
  scene.add(stars);

  // sand
  const sandGeo = new THREE.PlaneGeometry(54, 440, 27, 146);
  sandGeo.rotateX(-Math.PI / 2);
  { const p = sandGeo.attributes.position;
    for (let i = 0; i < p.count; i++) { const x = p.getX(i) - 13, z = p.getZ(i) - 190; p.setXYZ(i, x, sandHeight(x, z), z); }
    sandGeo.computeVertexNormals(); }
  const sandMat = new THREE.MeshStandardMaterial({ color: '#ead4a8', flatShading: true, roughness: 1 });
  scene.add(new THREE.Mesh(sandGeo, sandMat));

  // sea
  const seaGeo = new THREE.PlaneGeometry(520, 440, 130, 110);
  seaGeo.rotateX(-Math.PI / 2); seaGeo.translate(2 + 260, SEA_Y, -190);
  const seaMat = new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 }, uDeep: { value: new THREE.Color() }, uShallow: { value: new THREE.Color() }, uRefl: { value: new THREE.Color() },
      uSunDir: { value: new THREE.Vector3(1, 1, 0) }, uSunCol: { value: new THREE.Color() }, uSunI: { value: 1 }, uFog: { value: new THREE.Color() },
    },
    vertexShader: `uniform float uTime; varying vec3 vWorld;
      void main(){ vec3 p = position; float amp = smoothstep(2.0,22.0,p.x);
        p.y += amp*(sin(p.x*0.33+uTime*0.9)*0.16 + sin(p.z*0.21+uTime*0.7+p.x*0.1)*0.2 + sin((p.x+p.z)*0.55+uTime*1.3)*0.07);
        vec4 w = modelMatrix*vec4(p,1.0); vWorld = w.xyz; gl_Position = projectionMatrix*viewMatrix*w; }`,
    fragmentShader: `varying vec3 vWorld; uniform vec3 uDeep,uShallow,uRefl,uSunDir,uSunCol,uFog; uniform float uSunI;
      void main(){ vec3 n = normalize(cross(dFdx(vWorld),dFdy(vWorld))); if(n.y<0.0) n=-n;
        vec3 v = normalize(cameraPosition - vWorld);
        float fres = pow(1.0-max(dot(n,v),0.0),3.0);
        float depth = smoothstep(0.0,45.0,vWorld.x-4.0);
        vec3 base = mix(uShallow,uDeep,depth);
        vec3 col = mix(base,uRefl,clamp(fres*0.9+0.08,0.0,1.0));
        vec3 r = reflect(-normalize(uSunDir),n);
        col += uSunCol*pow(max(dot(r,v),0.0),90.0)*uSunI*1.4;
        float d = length(cameraPosition-vWorld);
        col = mix(col,uFog,smoothstep(70.0,360.0,d));
        gl_FragColor = vec4(col,1.0);
        #include <colorspace_fragment>
      }`,
  });
  scene.add(new THREE.Mesh(seaGeo, seaMat));

  // foam
  const foamTex = foamTexture();
  const foamMat = new THREE.MeshBasicMaterial({ map: foamTex, transparent: true, depthWrite: false, opacity: 0.8, fog: false });
  const foam = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 440), foamMat);
  foam.rotation.x = -Math.PI / 2; foam.position.set(5, -0.12, -190);
  scene.add(foam);

  // props
  const r = rand(42);
  const palms = [];
  for (let z = 6; z > -270; z -= 4.5 + r() * 6) {
    const p = makePalm(r);
    const x = -6.5 - r() * 9;
    p.position.set(x, sandHeight(x, z) - 0.1, z);
    p.scale.setScalar(0.85 + r() * 0.5);
    scene.add(p); palms.push(p);
  }
  // back-row taller palms
  for (let z = 0; z > -270; z -= 9 + r() * 8) {
    const p = makePalm(r); const x = -20 - r() * 12;
    p.position.set(x, sandHeight(x, z), z); p.scale.setScalar(1.3 + r() * 0.4); scene.add(p); palms.push(p);
  }
  const shacks = [];
  [[-16, '#2a9d8f'], [-60, '#e76f51'], [-112, '#f4a261'], [-168, '#457b9d'], [-214, '#e9c46a']].forEach(([z, c], i) => {
    const s = makeShack(r, c); const x = -11;
    s.position.set(x, sandHeight(x, z), z); s.rotation.y = -Math.PI / 2 * 0.0 + 0.35; scene.add(s); shacks.push(s);
    for (let k = 0; k < 2; k++) {
      const u = makeUmbrella(['#e63946', '#ffd166', '#06d6a0', '#118ab2', '#ef476f'][(i + k * 2) % 5]);
      const ux = -2.2 + r() * 3.5, uz = z + 5 + k * 5 + r() * 3; u.position.set(ux, sandHeight(ux, uz), uz); scene.add(u);
    }
  });
  const rocks = new THREE.MeshStandardMaterial({ color: '#8d867b', flatShading: true });
  for (let i = 0; i < 40; i++) {
    const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(0.3 + r() * 0.7, 0), rocks);
    const x = 1 + r() * 4, z = -r() * 260; rock.position.set(x, sandHeight(x, z) + 0.1, z); rock.scale.y = 0.6; rock.rotation.set(r() * 3, r() * 3, 0); scene.add(rock);
  }
  const boats = [];
  for (let i = 0; i < 6; i++) {
    const b = makeBoat(['#e63946', '#ffd166', '#2a9d8f', '#f4a261', '#fff', '#457b9d'][i]);
    b.position.set(24 + r() * 40, SEA_Y, -20 - i * 40 - r() * 20); b.rotation.y = r() * 0.8 - 0.4; scene.add(b); boats.push(b);
  }
  // distant hills
  const hillMat = new THREE.MeshStandardMaterial({ color: '#4c6a78', flatShading: true });
  for (let i = 0; i < 9; i++) {
    const h = new THREE.Mesh(new THREE.ConeGeometry(55 + r() * 40, 28 + r() * 30, 6), hillMat);
    h.position.set(-150 - r() * 60, 6, -i * 45 + 20); scene.add(h);
  }
  const island = new THREE.Mesh(new THREE.ConeGeometry(45, 26, 6), hillMat);
  island.position.set(300, 4, -130); scene.add(island);

  // clouds
  const clouds = [];
  for (let i = 0; i < 14; i++) {
    const c = makeCloud(r); c.position.set(-60 + r() * 260, 55 + r() * 30, 40 - r() * 330); scene.add(c); clouds.push(c);
  }

  // bonfire
  const fire = new THREE.Group(); fire.position.set(-1, sandHeight(-1, BONFIRE_Z), BONFIRE_Z);
  const logMat = new THREE.MeshStandardMaterial({ color: '#5a3b22', flatShading: true });
  for (let i = 0; i < 5; i++) { const l = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.14, 1.6, 6), logMat); l.rotation.z = Math.PI / 2 - 0.5; l.rotation.y = (i / 5) * Math.PI * 2; l.position.y = 0.25; fire.add(l); }
  const flames = [];
  [['#ff4d1a', 0.9, 1.9], ['#ff9a1a', 0.65, 1.5], ['#ffd54a', 0.4, 1.1]].forEach(([c, rad, h]) => {
    const f = new THREE.Mesh(new THREE.ConeGeometry(rad, h, 6), new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: 0.0, fog: false }));
    f.position.y = h / 2 + 0.2; fire.add(f); flames.push(f);
  });
  const fireLight = new THREE.PointLight('#ff8a3c', 0, 55, 1.4); fireLight.position.y = 1.2; fire.add(fireLight);
  const spN = 70, spPos = new Float32Array(spN * 3), spSeed = Array.from({ length: spN }, () => r());
  const spGeo = new THREE.BufferGeometry(); spGeo.setAttribute('position', new THREE.BufferAttribute(spPos, 3));
  const sparks = new THREE.Points(spGeo, new THREE.PointsMaterial({ color: '#ffb347', size: 2.4, sizeAttenuation: false, transparent: true, opacity: 0, fog: false, depthWrite: false }));
  fire.add(sparks);
  scene.add(fire);

  // figure
  const figure = makeFigure(); scene.add(figure);

  // ───────── update ─────────
  const lookTarget = new THREE.Vector3();
  const sunDir = new THREE.Vector3(), moonDir = new THREE.Vector3();
  let lastZ = 0, walkPhase = 0, figZ = -9;
  const smooth = { cx: 0, cy: 0 };

  function update(p, t, dt, mouse, intro) {
    const k = sample(p);
    const ease = p; // linear journey
    const z = -PATH_LEN * ease;
    const camX = Math.sin(z * 0.018) * 1.4 - 0.5;

    // sun & moon
    const a = THREE.MathUtils.lerp(0.02, Math.PI - 0.02, Math.min(p / 0.8, 1.05));
    sunDir.set(Math.cos(a) * 0.85, Math.sin(a) * 0.72 - 0.02, -0.5).normalize();
    const m = ss(p, 0.78, 1.0);
    moonDir.set(0.35 - m * 0.1, 0.12 + m * 0.55, -0.7).normalize();

    // camera
    const bob = Math.sin(walkPhase * 0.5) * 0.04;
    const introDrop = intro ? (1 - intro) * 0.9 : 0;
    camera.position.set(camX, sandHeight(camX, z) + 1.75 + bob - introDrop, z);
    const fireMix = ss(p, 0.93, 1.0);
    lookTarget.set(camX + 8, 2.6 - introDrop * 0.3 + (1 - ss(p, 0, 0.1)) * 0.6, z - 28);
    if (fireMix > 0) lookTarget.lerp(new THREE.Vector3(-1, 1.6, BONFIRE_Z), fireMix);
    camera.lookAt(lookTarget);
    smooth.cx += (mouse.x - smooth.cx) * Math.min(1, dt * 3);
    smooth.cy += (mouse.y - smooth.cy) * Math.min(1, dt * 3);
    camera.rotation.y -= smooth.cx * 0.06;
    camera.rotation.x += smooth.cy * 0.035;

    // sky follows camera
    sky.position.copy(camera.position);
    stars.position.copy(camera.position);
    const sd = sunDir.clone().multiplyScalar(420).add(camera.position);
    sunMesh.position.copy(sd); sunMesh.lookAt(camera.position);
    sunMesh.visible = sunDir.y > -0.06;
    const sc = 1 + (1 - Math.min(1, sunDir.y * 3)) * 0.5;
    sunMesh.scale.setScalar(sc);
    sunMesh.material.color.copy(k.sun).lerp(tmpA.set('#ffffff'), 0.4 * Math.min(1, sunDir.y * 2));
    moonMesh.position.copy(moonDir.clone().multiplyScalar(420).add(camera.position)); moonMesh.lookAt(camera.position);
    moonMesh.material.opacity = m;
    stars.material.opacity = ss(p, 0.78, 0.93) * 0.95 + 0.25 * (1 - ss(p, 0, 0.05));

    skyMat.uniforms.uTop.value.copy(k.top); skyMat.uniforms.uBot.value.copy(k.bot);
    const glowDir = m > 0.5 ? moonDir : sunDir;
    skyMat.uniforms.uSunDir.value.copy(glowDir);
    skyMat.uniforms.uGlow.value.copy(k.sun);
    skyMat.uniforms.uGlowI.value = m > 0.5 ? 0.25 : 0.9;
    scene.fog.color.copy(k.bot).lerp(k.top, 0.18);
    scene.background = null;

    // lights
    hemi.color.copy(k.top).lerp(tmpA.set('#ffffff'), 0.4); hemi.groundColor.copy(k.bot).multiplyScalar(0.6);
    hemi.intensity = k.hemi;
    const lightDir = m > 0.5 ? moonDir : sunDir;
    sunLight.position.copy(lightDir).multiplyScalar(80).add(camera.position);
    sunLight.target.position.copy(camera.position);
    sunLight.color.copy(k.sun); sunLight.intensity = k.sunI * (m > 0.5 ? 0.9 : Math.max(0.15, Math.min(1, sunDir.y * 2.5 + 0.3)));

    // sea
    const u = seaMat.uniforms;
    u.uTime.value = t; u.uDeep.value.copy(k.deep); u.uShallow.value.copy(k.shallow);
    u.uRefl.value.copy(k.bot).lerp(k.top, 0.35); u.uSunDir.value.copy(glowDir); u.uSunCol.value.copy(k.sun);
    u.uSunI.value = m > 0.5 ? 0.45 : Math.max(0.2, Math.min(1.6, sunDir.y * 4 + 0.6)); u.uFog.value.copy(scene.fog.color);
    foam.position.x = 5 + Math.sin(t * 0.6) * 0.7; foam.position.z = camera.position.z - 120;
    foam.material.opacity = (0.55 + 0.25 * Math.sin(t * 0.6 + 1.5)) * Math.max(0.35, k.lum);
    foam.scale.x = 1 + 0.25 * Math.sin(t * 0.6);
    // keep foam plane long enough
    foam.geometry.parameters.height; // (static 440 tall, centered on camera.z-120 covers path)

    sandMat.color.set('#ead4a8').multiplyScalar(0.9 + 0.1 * k.lum);

    // props
    palms.forEach((pl, i) => { pl.userData.sway.rotation.z = Math.sin(t * 0.8 + i) * 0.03; pl.userData.sway.rotation.x = Math.cos(t * 0.6 + i * 1.7) * 0.025; });
    boats.forEach((b, i) => { b.position.y = SEA_Y + 0.08 + Math.sin(t * 0.9 + i * 2) * 0.12; b.rotation.z = Math.sin(t * 0.7 + i) * 0.05; });
    clouds.forEach((c, i) => {
      c.position.x += dt * (0.5 + (i % 3) * 0.3); if (c.position.x > 220) c.position.x = -90;
      c.userData.mat.color.set('#ffffff').lerp(k.bot, 0.4).multiplyScalar(0.25 + k.lum * 0.75);
    });
    const night = ss(p, 0.74, 0.9);
    shacks.forEach((s) => { s.userData.door.material.emissiveIntensity = night * 1.3; });

    // bonfire
    const fireOn = ss(p, 0.82, 0.97);
    fireLight.intensity = fireOn * (18 + Math.sin(t * 17) * 3 + Math.sin(t * 7.3) * 3);
    flames.forEach((f, i) => { f.material.opacity = fireOn * 0.9; f.scale.set(1 + Math.sin(t * 12 + i) * 0.08, 1 + Math.sin(t * 15 + i * 2) * 0.18, 1 + Math.cos(t * 11 + i) * 0.08); f.rotation.y = t * (1 + i); });
    sparks.material.opacity = fireOn;
    for (let i = 0; i < spN; i++) { const s = (t * 0.25 + spSeed[i]) % 1; spPos[i * 3] = Math.sin(spSeed[i] * 40 + t) * s * 1.2; spPos[i * 3 + 1] = 1 + s * 5; spPos[i * 3 + 2] = Math.cos(spSeed[i] * 33 + t) * s * 1.2; }
    spGeo.attributes.position.needsUpdate = true;

    // figure walking just ahead
    const dz = Math.abs(camera.position.z - lastZ); lastZ = camera.position.z;
    const target = Math.max(camera.position.z - (intro && intro < 1 ? 9 + (1 - intro) * 6 : 9), BONFIRE_Z + 7);
    figZ += (target - figZ) * Math.min(1, dt * 6);
    const moving = dz > 0.0008 || (intro != null && intro < 1);
    const speed = dz * 2.4 + (intro != null && intro < 1 ? dt * 0.8 : 0);
    walkPhase += speed * 2.6;
    const sat = ss(p, 0.965, 1.0);
    const fx = 1.2 + Math.sin(figZ * 0.018) * 0.4;
    figure.position.set(fx + (-1 + 2.2 - fx) * sat, sandHeight(fx, figZ) - 0.03, figZ);
    figure.rotation.y = Math.PI; // faces -z
    const U = figure.userData; const sw = Math.sin(walkPhase) * 0.6 * (1 - sat);
    U.legL.rotation.x = sw; U.legR.rotation.x = -sw; U.armL.rotation.x = -sw * 0.8; U.armR.rotation.x = sw * 0.8;
    U.body.position.y = Math.abs(Math.cos(walkPhase)) * 0.04 * (1 - sat) - sat * 0.55;
    U.legL.rotation.x += sat * -1.4; U.legR.rotation.x += sat * -1.4;
    if (sat > 0) { figure.rotation.y = Math.PI + sat * -1.1; }
    void moving;

    renderer.render(scene, camera);
    return k;
  }

  function resize() {
    const w = window.innerWidth, h = window.innerHeight;
    renderer.setSize(w, h, false); camera.aspect = w / h;
    camera.fov = w / h < 0.8 ? 74 : 62; camera.updateProjectionMatrix();
  }
  window.addEventListener('resize', resize); resize();

  return { update, renderer, camera, sample };
}
