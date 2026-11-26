// Page-peel for the About-me note. A fold line sweeps diagonally across the sheet (from the bottom-right
// corner toward the top-left). The part of the sheet beyond the line is mirrored across it and shown as the
// shaded back of the paper; the rest stays flat. peel 1 = nothing showing, peel 0 = flat page.
//   arrival  → animate 1 → 0 (the page lays itself down)      leaving → animate 0 → 1 (the page peels away)

const A0 = (35 * Math.PI) / 180;                          // fold direction on arrival (the fold travels toward the bottom-right)
let ALPHA = A0, N = [Math.cos(A0), Math.sin(A0)];       // on exit it is flipped, so the page lifts from the top-left corner
const smooth = (x) => { x = Math.min(1, Math.max(0, x)); return x * x * (3 - 2 * x); };
const ease = (x) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);

export function createPeel(note) {
  const page = note.querySelector('#plPage'), flap = note.querySelector('#plFlap');
  const shadow = page.parentElement, fshadow = flap.parentElement;
  const roll = note.querySelector('#plRoll');
  const fs = flap.querySelector('.fs'), cast = page.querySelector('.pl-cast');
  let W = 0, H = 0, smax = 0, cur = 1, curOut = 0, raf = 0;
  const EDGE = 16; // the torn border bleeds a few px outside the box; keep it, but nothing more

  const measure = () => { W = note.offsetWidth; H = note.offsetHeight; smax = ((W + 2 * EDGE) / 2) * Math.abs(N[0]) + ((H + 2 * EDGE) / 2) * Math.abs(N[1]); render(cur, curOut); };
  new ResizeObserver(measure).observe(note);

  // keep the part of a convex polygon where sgn * ((x - centre)·N - s) <= 0
  function clip(poly, sgn, s) {
    const cx = W / 2, cy = H / 2, out = [];
    const f = (p) => sgn * ((p[0] - cx) * N[0] + (p[1] - cy) * N[1] - s);
    for (let i = 0; i < poly.length; i++) {
      const a = poly[i], b = poly[(i + 1) % poly.length], fa = f(a), fb = f(b);
      if (fa <= 0) out.push(a);
      if ((fa < 0 && fb > 0) || (fa > 0 && fb < 0)) { const t = fa / (fa - fb); out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]); }
    }
    return out;
  }
  const css = (poly) => (poly.length < 3 ? 'polygon(0 0,0 0,0 0)' : 'polygon(' + poly.map((p) => `${p[0].toFixed(1)}px ${p[1].toFixed(1)}px`).join(',') + ')');

  // Arrival: the page unrolls from the scroll that came out of the bottle. A roll sits at the leading edge and the flat sheet grows
  // behind it, left to right; the roll thins out as the paper runs off it. (Leaving still uses the fold-and-fly peel below.)
  function unroll(p) {
    const u = 1 - p, E = EDGE, xe = -E + u * (W + 2 * E), R0 = H * 0.23, rw = u > 0.995 ? 0 : Math.max(5, R0 * Math.pow(1 - u, 0.85));
    note.style.visibility = p >= 0.999 ? 'hidden' : 'visible';
    page.style.clipPath = css([[-E, -E], [xe, -E], [xe, H + E], [-E, H + E]]);
    flap.style.clipPath = 'polygon(0 0,0 0,0 0)'; shadow.style.transform = ''; fshadow.style.transform = '';
    const cast0 = Math.max(0, Math.min(1, u * 8));                                  // soft shadow the roll throws on the sheet
    place(fs, -9999, -9999); place(cast, -9999, -9999);
    roll.style.display = rw > 0 ? 'block' : 'none';
    roll.style.width = rw.toFixed(1) + 'px'; roll.style.left = (xe - rw * 0.1).toFixed(1) + 'px';
    roll.style.setProperty('--sh', (cast0 * Math.min(60, rw * 0.8)).toFixed(1) + 'px');
  }
  const place = (el, x, y) => { el.style.left = x + 'px'; el.style.top = y + 'px'; el.style.transform = `rotate(${ALPHA}rad)`; };
  function render(p, out = 0) {
    cur = p; curOut = out; if (!W) return;
    if (out <= 0) return unroll(p);
    roll.style.display = 'none';
    ALPHA = out > 0 ? A0 + Math.PI : A0; N = [Math.cos(ALPHA), Math.sin(ALPHA)];
    const s = smax * (1 - 2 * p); // fold position along N, measured from the sheet's centre (smax: flat, -smax: gone)
    note.style.visibility = p >= 0.999 ? 'hidden' : 'visible';
    const rect = [[-EDGE, -EDGE], [W + EDGE, -EDGE], [W + EDGE, H + EDGE], [-EDGE, H + EDGE]];
    page.style.clipPath = css(clip(rect, 1, s));       // flat part of the paper
    flap.style.clipPath = css(clip(rect, -1, s));      // part that is folded over (in its own, unfolded, coordinates)
    // mirror it across the fold line: x' = x - 2((x - c)·N - s) N
    const a = 1 - 2 * N[0] * N[0], b = -2 * N[0] * N[1], d = 1 - 2 * N[1] * N[1];
    const k = 2 * ((W / 2) * N[0] + (H / 2) * N[1] + s);
    flap.style.transform = `matrix(${a},${b},${b},${d},${k * N[0]},${k * N[1]})`;
    flap.style.opacity = 1;                                          // the paper stays solid the whole way
    // the whole sheet also slides off toward the bottom-right corner of the screen as it peels
    const f = Math.pow(out, 1.5), vw = window.innerWidth, vh = window.innerHeight;
    const fly = f < 0.0005 ? '' : `translate(${(f * (vw * 0.5 + W + 520)).toFixed(1)}px,${(f * (vh * 0.5 + H + 380)).toFixed(1)}px) rotate(${(f * 16).toFixed(2)}deg)`;
    shadow.style.transform = fly; fshadow.style.transform = fly;
    const px = W / 2 + N[0] * s, py = H / 2 + N[1] * s; // a point on the fold line
    place(fs, px, py); place(cast, px, py);
  }

  const api = {
    set: (p, out = 0) => { cancelAnimationFrame(raf); render(p, out); },
    animate(from, to, ms) {
      cancelAnimationFrame(raf);
      return new Promise((res) => {
        if (ms <= 20) { render(to); return res(); }
        const t0 = performance.now();
        const step = (now) => {
          const t = Math.min(1, (now - t0) / ms);
          render(from + (to - from) * ease(t));
          if (t < 1) raf = requestAnimationFrame(step); else res();
        };
        raf = requestAnimationFrame(step);
      });
    },
    value: () => cur,
  };
  return api;
}
