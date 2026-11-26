// The string round the scroll, drawn procedurally so it can really be pulled undone: a twisted blue-and-white cord wound
// 1.6 times round the (tilted) scroll and knotted. Pull one end and the cord slides round the paper, the free end is drawn
// through the wraps, the knot slips, and the whole cord is drawn out. Coordinates are in the bottle image's pixels (442 x 1106).
const D2R = Math.PI / 180;
const AX = 23 * D2R, V = [Math.cos(AX), Math.sin(AX)], U = [Math.sin(AX), -Math.cos(AX)];   // across / along the (tilted) scroll
const C0 = [231, 748], R = 58, TURNS = 1.6, PITCH = 14, TH0 = 1.0, LB = 44, LA = 72, W = 6.4;
export const IMG = { w: 442, h: 1106, ml: 0.5 * 442, mr: 0.8 * 442, mb: 0.5 * 1106 };      // canvas margins around the bottle (px, image space)
const TAU = Math.PI * 2;

const helixPos = (th) => {
  const h = -PITCH * TURNS / 2 + (PITCH * (th - TH0)) / TAU, c = Math.cos(th), s = Math.sin(th);
  return { x: C0[0] + V[0] * R * s + U[0] * h, y: C0[1] + V[1] * R * s + U[1] * h + 0.18 * R * c, f: c > 0.03 };
};
const TH1 = TH0 + TURNS * TAU, K0 = helixPos(TH0), K1 = helixPos(TH1);
const helix = []; for (let th = TH0; th <= TH1 + 1e-6; th += 0.07) helix.push(helixPos(th));
let LH = 0; for (let i = 1; i < helix.length; i++) LH += Math.hypot(helix[i].x - helix[i - 1].x, helix[i].y - helix[i - 1].y);
export const ROPE_LEN = LB + LH;

export function createRope(canvas) {
  const ctx = canvas.getContext('2d');
  let S = 2;
  function size(ks, scale) {                                        // ks: css px per image px; scale: how much the scroll is enlarged at most
    S = Math.min(3, Math.max(1, ks * scale * Math.min(devicePixelRatio || 1, 1.5)));
    const w = IMG.w + IMG.ml + IMG.mr, h = IMG.h + IMG.mb;
    canvas.width = Math.round(w * S); canvas.height = Math.round(h * S);
    canvas.style.width = w * ks + 'px'; canvas.style.height = h * ks + 'px'; canvas.style.left = -IMG.ml * ks + 'px'; canvas.style.top = '0px';
    canvas.style.transformOrigin = `${(0.509 * IMG.w + IMG.ml) * ks}px ${0.687 * IMG.h * ks}px`;
  }
  function polyline(p) {                                            // the cord's current shape, from its free end B to the pulled end A
    const q = Math.min(1, p / ROPE_LEN), pts = [];
    const dB = [-0.27, 1], nB = Math.hypot(dB[0], dB[1]);
    for (let t = LB; t >= 0; t -= 4) { const s = Math.sin(t / 22) * 4; pts.push({ x: K0.x + (dB[0] / nB) * t - (dB[1] / nB) * s, y: K0.y + (dB[1] / nB) * t + (dB[0] / nB) * s, f: true }); }
    for (const h of helix) pts.push(h);
    const a0 = [0.12, 1], a1 = [0.5, 0.88], d = [a0[0] + (a1[0] - a0[0]) * q, a0[1] + (a1[1] - a0[1]) * q], nd = Math.hypot(d[0], d[1]), dx = d[0] / nd, dy = d[1] / nd;
    const amp = 11 + 26 * q, LAt = LA + p;
    for (let t = 4; t <= LAt; t += 4) { const w = Math.sin(t / 44 + 0.6) * amp * Math.min(1, t / 50); pts.push({ x: K1.x + dx * t - dy * w, y: K1.y + dy * t + dx * w, f: true }); }
    return pts;
  }
  function stroke(run, a0) {                                        // run: array of {x,y}; a0: cord arc-length where it starts (keeps the twist on the cord)
    if (run.length < 2) return;
    const path = () => { ctx.beginPath(); ctx.moveTo(run[0].x, run[0].y); for (let i = 1; i < run.length; i++) ctx.lineTo(run[i].x, run[i].y); };
    ctx.lineCap = 'butt'; ctx.lineJoin = 'round'; ctx.setLineDash([]);
    ctx.strokeStyle = 'rgba(35,25,10,.28)'; ctx.lineWidth = W + 2.2; ctx.save(); ctx.translate(1.6, 2.4); path(); ctx.stroke(); ctx.restore();   // soft shadow on the paper
    ctx.strokeStyle = '#eef3f6'; ctx.lineWidth = W; path(); ctx.stroke();
    ctx.strokeStyle = '#6f95b6'; ctx.setLineDash([4.2, 4.2]); ctx.lineDashOffset = -a0; path(); ctx.stroke();
    ctx.strokeStyle = 'rgba(40,60,85,.25)'; ctx.lineWidth = 1.2; ctx.setLineDash([]); ctx.save(); ctx.translate(0, W * 0.32); path(); ctx.stroke(); ctx.restore(); // underside shade
  }
  function draw(p) {
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.setTransform(S, 0, 0, S, IMG.ml * S, 0);
    const pts = polyline(p); let s = 0, run = [], runStart = 0, prev = null;
    for (let i = 0; i < pts.length; i++) {
      const pt = pts[i]; if (i) s += Math.hypot(pt.x - pts[i - 1].x, pt.y - pts[i - 1].y);
      if (s < p) { prev = pt; continue; }                           // this stretch has already been pulled out
      if (!pt.f) { stroke(run, runStart); run = []; prev = pt; continue; }   // behind the scroll: not drawn
      if (!run.length) { runStart = s; if (prev && prev.f && s - p < 6) run.push({ x: prev.x, y: prev.y }); }
      run.push(pt); prev = pt;
    }
    stroke(run, runStart);
    const kn = 1 - Math.min(1, p / 22);                               // the knot at the crossing slips undone as soon as the cord moves
    if (kn > 0.02) {
      ctx.save(); ctx.translate(K1.x, K1.y); ctx.rotate(AX); ctx.scale(kn, kn);
      ctx.fillStyle = 'rgba(35,25,10,.3)'; ctx.beginPath(); ctx.ellipse(1.5, 2.5, 10, 8, 0, 0, TAU); ctx.fill();
      const g = ctx.createLinearGradient(-10, -8, 10, 8); g.addColorStop(0, '#f4f8fa'); g.addColorStop(0.5, '#84a6c2'); g.addColorStop(1, '#e8eff3');
      ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(0, 0, 9.5, 7.5, 0, 0, TAU); ctx.fill();
      ctx.restore();
    }
  }
  return { size, draw, ropeLen: ROPE_LEN };
}
