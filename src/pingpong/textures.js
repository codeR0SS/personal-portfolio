import * as THREE from 'three';

// Procedural textures drawn on canvases, so the game needs no downloaded images
// apart from the sand photo.

export function rng(seed) {
  let s = seed;
  return () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;
}

export function canvas(w, h, draw) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d');
  draw(ctx, w, h);
  return c;
}

export function tex(c, { srgb = true, repeat = null } = {}) {
  const t = new THREE.CanvasTexture(c);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  if (repeat) {
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(repeat[0], repeat[1]);
  }
  return t;
}

/** Height canvas (grey = height) -> tangent-space normal map. */
export function normalFrom(c, strength = 2, wrap = true) {
  const w = c.width;
  const h = c.height;
  const src = c.getContext('2d').getImageData(0, 0, w, h).data;
  const out = new ImageData(w, h);
  const H = (x, y) => {
    if (wrap) { x = (x + w) % w; y = (y + h) % h; } else { x = Math.max(0, Math.min(w - 1, x)); y = Math.max(0, Math.min(h - 1, y)); }
    return src[(y * w + x) * 4] / 255;
  };
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const dx = (H(x + 1, y) - H(x - 1, y)) * strength;
      const dy = (H(x, y + 1) - H(x, y - 1)) * strength;
      const l = Math.hypot(dx, dy, 1);
      const i = (y * w + x) * 4;
      out.data[i] = ((-dx / l) * 0.5 + 0.5) * 255;
      out.data[i + 1] = ((dy / l) * 0.5 + 0.5) * 255;
      out.data[i + 2] = ((1 / l) * 0.5 + 0.5) * 255;
      out.data[i + 3] = 255;
    }
  }
  const n = document.createElement('canvas');
  n.width = w;
  n.height = h;
  n.getContext('2d').putImageData(out, 0, 0);
  return n;
}

function noise(ctx, w, h, r, count, size, alpha, col = '0,0,0') {
  for (let i = 0; i < count; i++) {
    ctx.fillStyle = `rgba(${col},${alpha * r()})`;
    const s = size * (0.4 + r());
    ctx.fillRect(r() * w, r() * h, s, s);
  }
}

// ── wood grain (for paddle handle, edge ply, driftwood) ──
export function woodCanvas(w, h, base, dark, seed = 3, rings = 34) {
  const r = rng(seed);
  return canvas(w, h, (x) => {
    x.fillStyle = base;
    x.fillRect(0, 0, w, h);
    for (let i = 0; i < rings; i++) {
      x.strokeStyle = dark;
      x.globalAlpha = 0.08 + r() * 0.22;
      x.lineWidth = 0.6 + r() * 2.4;
      const y0 = r() * h;
      x.beginPath();
      x.moveTo(0, y0);
      for (let k = 1; k <= 8; k++) x.lineTo((k / 8) * w, y0 + Math.sin(k * 0.9 + i) * h * 0.012 + (r() - 0.5) * 3);
      x.stroke();
    }
    x.globalAlpha = 1;
    noise(x, w, h, r, 1500, 1.4, 0.12);
  });
}

// ── weathered driftwood board with a grain height for the normal map ──
export function driftwood(w, h, seed = 9) {
  const r = rng(seed);
  const height = canvas(w, h, (x) => {
    x.fillStyle = '#808080';
    x.fillRect(0, 0, w, h);
    for (let i = 0; i < 160; i++) {
      x.strokeStyle = r() > 0.5 ? '#5a5a5a' : '#a0a0a0';
      x.globalAlpha = 0.3 + r() * 0.5;
      x.lineWidth = 0.5 + r() * 2;
      const y0 = r() * h;
      x.beginPath();
      x.moveTo(0, y0);
      x.bezierCurveTo(w * 0.33, y0 + (r() - 0.5) * 14, w * 0.66, y0 + (r() - 0.5) * 14, w, y0 + (r() - 0.5) * 8);
      x.stroke();
    }
    // plank gaps
    x.globalAlpha = 1;
    x.fillStyle = '#202020';
    [0.34, 0.67].forEach((p) => x.fillRect(0, p * h - 2, w, 4));
  });
  return height;
}

// ── table top: paint, lines and faint wear ──
export function tableTop(wPx, hPx, lineFrac) {
  const r = rng(21);
  return canvas(wPx, hPx, (x) => {
    const g = x.createLinearGradient(0, 0, wPx, hPx);
    g.addColorStop(0, '#1b4a73');
    g.addColorStop(1, '#174268');
    x.fillStyle = g;
    x.fillRect(0, 0, wPx, hPx);
    noise(x, wPx, hPx, r, 9000, 1.6, 0.06);
    noise(x, wPx, hPx, r, 2500, 1.4, 0.05, '255,255,255');
    const lw = Math.round(wPx * lineFrac);
    x.fillStyle = '#f2f1ec';
    x.fillRect(0, 0, lw, hPx);
    x.fillRect(wPx - lw, 0, lw, hPx);
    x.fillRect(0, 0, wPx, lw);
    x.fillRect(0, hPx - lw, wPx, lw);
    x.fillRect(wPx / 2 - Math.max(1, lw * 0.15), 0, Math.max(2, lw * 0.3), hPx);
    // scuffs near the ends where players stand
    x.globalAlpha = 0.07;
    x.fillStyle = '#ffffff';
    for (let i = 0; i < 60; i++) {
      const yy = r() < 0.5 ? r() * hPx * 0.15 : hPx - r() * hPx * 0.15;
      x.fillRect(r() * wPx, yy, 6 + r() * 30, 1);
    }
    x.globalAlpha = 1;
  });
}

// ── pimpled rubber height ──
export function rubberHeight() {
  return canvas(128, 128, (x, w, h) => {
    x.fillStyle = '#808080';
    x.fillRect(0, 0, w, h);
    const step = 8;
    for (let yy = 0; yy < h; yy += step) {
      for (let xx = 0; xx < w; xx += step) {
        const g = x.createRadialGradient(xx + 4, yy + 4, 0, xx + 4, yy + 4, 3.6);
        g.addColorStop(0, '#d0d0d0');
        g.addColorStop(1, '#808080');
        x.fillStyle = g;
        x.fillRect(xx, yy, step, step);
      }
    }
  });
}

// ── net mesh with alpha ──
export function netCanvas() {
  return canvas(512, 64, (x, w, h) => {
    x.clearRect(0, 0, w, h);
    x.strokeStyle = 'rgba(20,24,30,0.95)';
    x.lineWidth = 1.3;
    for (let i = 0; i <= w; i += 5) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i, h); x.stroke(); }
    for (let j = 0; j <= h; j += 5) { x.beginPath(); x.moveTo(0, j); x.lineTo(w, j); x.stroke(); }
    x.fillStyle = '#f4f4f0';
    x.fillRect(0, 0, w, 7);
  });
}

// ── palm frond: rachis + leaflets on transparent ground ──
export function frondCanvas(seed = 4) {
  const r = rng(seed);
  return canvas(256, 1024, (x, w, h) => {
    x.clearRect(0, 0, w, h);
    const cx = w / 2;
    for (let i = 0; i < 70; i++) {
      const t = i / 70;
      const y = h * (0.04 + t * 0.94);
      const len = w * 0.48 * Math.sin(Math.PI * (0.12 + t * 0.82)) * (0.85 + r() * 0.25);
      for (const side of [-1, 1]) {
        const ang = 0.55 + r() * 0.25;
        const ex = cx + side * len * Math.cos(ang * 0.35);
        const ey = y - len * Math.sin(ang) * 0.55;
        const g = x.createLinearGradient(cx, y, ex, ey);
        const yellow = r() < 0.12;
        g.addColorStop(0, yellow ? '#8a8a3a' : '#2f5e2a');
        g.addColorStop(1, yellow ? '#b5a25a' : r() < 0.5 ? '#4f8a3a' : '#3f7a34');
        x.strokeStyle = g;
        x.lineWidth = 4.5 + r() * 2.5;
        x.lineCap = 'round';
        x.beginPath();
        x.moveTo(cx, y);
        x.quadraticCurveTo(cx + side * len * 0.5, y - len * 0.15, ex, ey);
        x.stroke();
      }
    }
    x.strokeStyle = '#6b6a3a';
    x.lineWidth = 6;
    x.beginPath();
    x.moveTo(cx, 0);
    x.lineTo(cx, h);
    x.stroke();
  });
}

// ── palm bark: horizontal rings ──
export function barkCanvas(seed = 6) {
  const r = rng(seed);
  return canvas(256, 512, (x, w, h) => {
    const g = x.createLinearGradient(0, 0, w, 0);
    g.addColorStop(0, '#7d6d5c'); g.addColorStop(0.5, '#958472'); g.addColorStop(1, '#7a6a58');
    x.fillStyle = g;
    x.fillRect(0, 0, w, h);
    // irregular leaf-scar rings, wavy and broken
    let y = 0;
    while (y < h) {
      y += 14 + r() * 22;
      x.strokeStyle = `rgba(55,42,30,${0.18 + r() * 0.22})`;
      x.lineWidth = 1.5 + r() * 2.5;
      x.beginPath();
      let px = 0;
      x.moveTo(0, y);
      while (px < w) {
        px += 10 + r() * 20;
        const yy = y + (r() - 0.5) * 5;
        if (r() < 0.12) x.moveTo(px, yy); else x.lineTo(px, yy);
      }
      x.stroke();
      x.strokeStyle = `rgba(190,175,150,${0.1 + r() * 0.15})`;
      x.lineWidth = 1.2;
      x.beginPath(); x.moveTo(0, y + 3); x.lineTo(w, y + 3 + (r() - 0.5) * 4); x.stroke();
    }
    // vertical fissures
    for (let i = 0; i < 60; i++) {
      x.strokeStyle = `rgba(45,34,24,${0.08 + r() * 0.14})`;
      x.lineWidth = 0.8 + r() * 1.5;
      const x0 = r() * w;
      const y0 = r() * h;
      x.beginPath(); x.moveTo(x0, y0); x.lineTo(x0 + (r() - 0.5) * 6, y0 + 20 + r() * 60); x.stroke();
    }
    noise(x, w, h, r, 5000, 1.8, 0.12);
    noise(x, w, h, r, 2000, 1.8, 0.08, '230,220,200');
  });
}

// ── striped terry towel ──
export function towelCanvas() {
  const r = rng(13);
  return canvas(256, 512, (x, w, h) => {
    const cols = ['#d9532f', '#f3ead8', '#1f7f80', '#f3ead8', '#e8b13d', '#f3ead8'];
    const band = h / 12;
    for (let i = 0; i < 12; i++) { x.fillStyle = cols[i % cols.length]; x.fillRect(0, i * band, w, band); }
    noise(x, w, h, r, 14000, 1.2, 0.12);
    noise(x, w, h, r, 6000, 1.2, 0.1, '255,255,255');
    // fringe
    x.fillStyle = '#f3ead8';
    for (let i = 0; i < w; i += 4) { x.fillRect(i, 0, 2, 10); x.fillRect(i, h - 10, 2, 10); }
  });
}

export function fibreCanvas(seed = 17) {
  const r = rng(seed);
  return canvas(256, 256, (x, w, h) => {
    x.fillStyle = '#6b4a2b';
    x.fillRect(0, 0, w, h);
    for (let i = 0; i < 900; i++) {
      x.strokeStyle = `rgba(${r() < 0.5 ? '40,26,14' : '150,110,70'},${0.2 + r() * 0.4})`;
      x.lineWidth = 0.6 + r();
      const x0 = r() * w;
      const y0 = r() * h;
      x.beginPath();
      x.moveTo(x0, y0);
      x.lineTo(x0 + (r() - 0.5) * 8, y0 + 10 + r() * 25);
      x.stroke();
    }
  });
}

export function foamCanvas(seed = 2) {
  const r = rng(seed);
  return canvas(512, 64, (x, w, h) => {
    x.clearRect(0, 0, w, h);
    for (let i = 0; i < 2200; i++) {
      const t = r();
      const y = h * (0.35 + Math.pow(r(), 1.6) * 0.6);
      x.fillStyle = `rgba(255,255,255,${(0.25 + r() * 0.6) * (1 - Math.abs(y / h - 0.55))})`;
      x.beginPath();
      x.arc(t * w, y, 0.6 + r() * 2.2, 0, Math.PI * 2);
      x.fill();
    }
    const g = x.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, 'rgba(255,255,255,0)');
    g.addColorStop(0.5, 'rgba(255,255,255,0.55)');
    g.addColorStop(0.62, 'rgba(255,255,255,0.15)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    x.fillStyle = g;
    x.fillRect(0, 0, w, h);
  });
}
